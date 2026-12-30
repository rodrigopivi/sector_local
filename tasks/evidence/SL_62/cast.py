# One recording for each character, so that every line has the same voice. Usage: cast.py NAME FIRST_SEED TAKES
import sys,time
from pathlib import Path
import numpy as np, soundfile as sf, mlx.core as mx
from mlx_audio.tts.utils import load_model
here=Path(__file__).parent
ACCENT=' Native Latin American Spanish speaker from Peru, Andean Peruvian accent from Arequipa: clear consonants, seseo, never a Spain accent.'
CAST={
 'admin':('A mature woman of 62 with a low, deep alto voice, low pitch, slightly husky, calm and kind, speaking at a normal volume to somebody in front of her, like an office manager. Never high-pitched, never shouting.',
  ['Hola, trabajo en la administración de la Catedral. Las palomas ensucian y dañan sus muros de sillar. Toma este rifle: necesitamos que nos ayudes a despejar la plaza de palomas. Pero ten mucho cuidado de no herir a nadie, o habrá problemas.',
   '¡Hey, gracias por la ayuda con las palomas! Aquí tienes tu recompensa.',
   'Oye, últimamente hay muchos carteristas en la plaza. Cerca de la pileta hay una turista: ve a ayudarla, por favor.']),
 'tourist':('A woman of about 30, natural warm voice, worried, speaking low and close to somebody in a plaza. Low, calm pitch, natural fluent pace, never high-pitched, never shrill.',
  ['Estoy de visita y ese hombre de rojo no deja de mirar mi bolso. ¿Me ayudas si intenta algo?',
   '¡Me robó el bolso! ¡Corre!',
   '¡Mi bolso, gracias! ¡Y qué golpe! Mi primo Beto organiza un círculo de peleas: estás en la lista. Búscalo en el café del Pasaje de la Catedral, detrás de la Catedral.']),
}
name,first,takes=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);who,lines=CAST[name];out=here/name;out.mkdir(exist_ok=True)
model=load_model(str(here/'model'))
for k in range(first,first+takes):
    mx.random.seed(k*31)
    r=list(model.generate_voice_design(text='\n\n'.join(lines),language='spanish',instruct=who+ACCENT,max_tokens=420))
    a=np.concatenate([np.array(x.audio,dtype=np.float32).reshape(-1) for x in r]);sf.write(out/f'take{k}.wav',a,r[0].sample_rate);print(k,round(len(a)/r[0].sample_rate,1),flush=True)
