# The administrator of the plaza: her lines in one recording, so that they share one voice. Then what was heard, with times.
import time,json
from pathlib import Path
import numpy as np, soundfile as sf, mlx.core as mx
from mlx_audio.tts.utils import load_model
here=Path(__file__).parent;out=here/'admin';out.mkdir(exist_ok=True)
WHO='A mature woman of 62 with a low, deep alto voice, low pitch, slightly husky, calm and kind, speaking at a normal volume to somebody in front of her, like an office manager. Never high-pitched, never shouting. Native Latin American Spanish speaker from Peru, Andean Peruvian accent from Arequipa: clear consonants, seseo, never a Spain accent.'
TEXT='Trabajo en la administración de la Catedral. Las palomas ensucian y dañan sus muros de sillar. ¿Me ayudas a despejar la plaza?\n\n¡Hey, gracias por la ayuda con las palomas! Aquí tienes tu recompensa.\n\nOye, últimamente hay muchos carteristas en la plaza. Cerca de la pileta hay una turista: ve a ayudarla, por favor.'
model=load_model(str(here/'model'))
for take in range(11,17):
    mx.random.seed(take*31);t=time.time()
    r=list(model.generate_voice_design(text=TEXT,language='spanish',instruct=WHO,max_tokens=420))
    a=np.concatenate([np.array(x.audio,dtype=np.float32).reshape(-1) for x in r]);sf.write(out/f'take{take}.wav',a,r[0].sample_rate)
    print(take,round(len(a)/r[0].sample_rate,1),'s made in',round(time.time()-t,1),flush=True)
