"""
Self-Hosted Open-Source Algerian Darija TTS & Voice Cloning Server
Supports:
  1. algerian-nlp/Hadra-TTS-kokoro (EL-HARRACHI-Lite 82M — fast even on CPU)
  2. Voice213/KasbahTTS-V0 (MIT License, F5-TTS / Habibi-TTS — GPU zero-shot cloning)
"""
import io
import os
import tempfile
from typing import Optional

import soundfile as sf
import torch
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from huggingface_hub import hf_hub_download

app = FastAPI(title="Voicer213 Open-Source Darija TTS Worker", version="1.0.0")

_kokoro_cache = {}
_kasbah_cache = {}


def load_kokoro():
    if "pipeline" in _kokoro_cache:
        return _kokoro_cache
    from kokoro import KModel, KPipeline

    repo = "algerian-nlp/Hadra-TTS-kokoro"
    config_path = hf_hub_download(repo, "config.json")
    ckpt_path = hf_hub_download(repo, "kokoro_arabic.pth")
    device = "cuda" if torch.cuda.is_available() else "cpu"
    model = KModel(config=config_path, model=ckpt_path).to(device).eval()
    model.vocab["ʕ"] = 7
    model.vocab["ħ"] = 8
    pipeline = KPipeline(lang_code="a", model=model)
    _kokoro_cache["model"] = model
    _kokoro_cache["pipeline"] = pipeline
    _kokoro_cache["device"] = device
    return _kokoro_cache


def darja_to_ipa(text: str) -> str:
    ar_to_ipa = [
        ("گ", "ɡ"), ("ڤ", "v"), ("پ", "p"),
        ("ع", "ʕ"), ("ح", "ħ"), ("خ", "x"), ("ش", "ʃ"), ("ج", "ʒ"),
    ]
    for ar, ipa in ar_to_ipa:
        text = text.replace(ar, ipa)
    return text


def load_kasbah():
    if "model" in _kasbah_cache:
        return _kasbah_cache
    from f5_tts.infer.utils_infer import load_model, load_vocoder
    from f5_tts.model import DiT

    repo = "Voice213/KasbahTTS-V0"
    ckpt = hf_hub_download(repo, "ALGERIA.safetensors")
    vocab = hf_hub_download(repo, "vocab.txt")
    vocoder = load_vocoder(vocoder_name="vocos", is_local=False)
    model = load_model(
        DiT,
        dict(dim=1024, depth=22, heads=16, ff_mult=2, text_dim=512, conv_layers=4),
        ckpt_path=ckpt,
        vocab_file=vocab,
    )
    _kasbah_cache["model"] = model
    _kasbah_cache["vocoder"] = vocoder
    return _kasbah_cache


@app.get("/health")
def health():
    return {
        "ok": True,
        "cuda": torch.cuda.is_available(),
        "engines": ["hadra-kokoro-82m", "voice213-kasbahtts-v0"],
    }


@app.post("/tts")
async def synthesize(
    text: str = Form(...),
    voice: str = Form("kahwa"),
    ref_text: str = Form(""),
    speed: float = Form(1.0),
    ref_audio: Optional[UploadFile] = File(None),
):
    if not text.strip():
        raise HTTPException(status_code=400, detail="Text is required.")

    # Use Voice213/KasbahTTS-V0 when a custom reference clip is supplied or voice == kasbah_custom
    if ref_audio is not None or voice == "kasbah_custom":
        if ref_audio is None:
            raise HTTPException(status_code=400, detail="ref_audio is required for kasbah_custom cloning.")
        from f5_tts.infer.utils_infer import preprocess_ref_audio_text
        from habibi_tts.infer.utils_infer import infer_process

        cache = load_kasbah()
        raw_bytes = await ref_audio.read()
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            tmp.write(raw_bytes)
            tmp_path = tmp.name

        try:
            proc_audio, proc_text = preprocess_ref_audio_text(tmp_path, ref_text)
            audio, sr, _ = infer_process(
                ref_audio=proc_audio,
                ref_text=proc_text,
                gen_text=text.strip(),
                model_obj=cache["model"],
                vocoder=cache["vocoder"],
                speed=speed,
            )
            buf = io.BytesIO()
            sf.write(buf, audio, sr, format="WAV")
            buf.seek(0)
            return StreamingResponse(buf, media_type="audio/wav")
        finally:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)

    # Otherwise use ultra-fast EL-HARRACHI-Lite (Hadra-TTS-kokoro)
    speaker = voice if voice in ("kahwa", "loubna", "rawi") else "kahwa"
    cache = load_kokoro()
    voice_path = hf_hub_download("algerian-nlp/Hadra-TTS-kokoro", f"voices/{speaker}.pt")
    voice_tensor = torch.load(voice_path, map_location=cache["device"], weights_only=True)

    phonemes = darja_to_ipa(text.strip())
    chunks = []
    for _gs, _ps, audio in cache["pipeline"](phonemes, voice=voice_tensor, speed=speed, split_pattern=r"\n+"):
        chunks.append(audio)

    if not chunks:
        raise HTTPException(status_code=500, detail="Kokoro generated empty audio.")

    import numpy as np
    full_audio = np.concatenate(chunks)
    buf = io.BytesIO()
    sf.write(buf, full_audio, 24000, format="WAV")
    buf.seek(0)
    return StreamingResponse(buf, media_type="audio/wav")
