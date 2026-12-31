# One recording for each character, so that every line has the same voice. Usage: cast.py NAME[,NAME] FIRST_SEED TAKES
import sys,time
from pathlib import Path
import numpy as np, soundfile as sf, mlx.core as mx
from mlx_audio.tts.utils import load_model
here=Path(__file__).parent
ACCENT=' Native Latin American Spanish speaker from Peru, Andean Peruvian accent from Arequipa: clear consonants, seseo, never a Spain accent.'
CAST={
 'tono10':('A man of about 45, an off-duty policeman, firm deep low voice, never high-pitched, calm, low and secretive as if telling a secret, serious but kind, worried for a young person, never shouting.',
  ['Hola. Tranquilo, no corras: soy policía. Entiendo que estás de repartidor para un grupo que vende weed.',
   'Hay carteles que controlan el centro de la ciudad. Debes tener cuidado con lo que haces.',
   'Sí, ya sé que tú no has hecho nada malo. Pero ahora los carteles te están buscando. Te has metido en un problema, así que ten mucho cuidado.',
   'Y otra cosa. Anoche vi hombres con túnicas entrar en El Inframundo, la discoteca en el sótano de una casona de Santa Catalina. Yo no te dije nada.']),
 'player':('A young man of about 25, calm natural voice, medium-low pitch, never high-pitched, friendly and sincere, a little out of breath, speaking to somebody close to him.',
  ['El mismo. Aquí está tu encomienda, bien cerrada. No sé qué lleva, ni pregunto.',
   'Es de tanto correr. Aquí está lo tuyo.',
   'Entonces compón algo bueno. Me falta uno.',
   'Yo no sabía nada de lo que había en estos paquetes.',
   'Yo solo hago entregas. Recién me entero de lo que llevaban.']),
 'leader':('A man of about 50, the boss of a gang, very deep low rough bass voice, cold, slow and threatening, sure of himself, never high-pitched, never screaming.',
  ['Alto ahí. Así que eres tú quien anda repartiendo paquetes en nuestra zona.',
   '¿Recién te enteras? Somos el cartel que controla esta ciudad. Aquí los paquetes reservados solo los repartimos nosotros.',
   'Nos quitaste cuatro clientes en un día, y eso se paga. Manos arriba.']),
 'gang':('A man of about 35, a member of a gang, low rough hoarse voice, low pitch, never high-pitched, urgent, calling to his companions in the street.',
  ['Ahí está. Que no se escape.','Rodéenlo. Por el otro lado.','Vámonos. Vámonos de aquí.']),
 'tono9':('A man of about 45, an off-duty policeman, firm deep low voice, never high-pitched, calm, low and secretive as if telling a secret, serious and urgent but never shouting, then relieved and warm at the end.',
  ['Malas noticias. El cartel ya sabe quién les arruinó el trabajo, y vienen por ti. Sube al techo del portal: solo hay una escalera, y ahí te puedes defender. Toma mi pistola y el rifle.',
   'Ya suben por la escalera. Usa la pistola, y cúbrete detrás de los tanques de agua.',
   'Cuidado: hay tiradores en los balcones de los portales. Cambia al rifle. Cuando veas un brillo, cúbrete.',
   'Vienen más por la escalera, y otro tirador en los balcones. Aguanta, que ya casi termina.',
   'Se acabó. Se fueron. Quédate con este chaleco y con un cargador más grande: los vas a necesitar.']),
 'tono8':('A man of about 45, an off-duty policeman, firm deep low voice, never high-pitched, calm, low and secretive as if telling a secret, then relieved and warm at the end.',
  ['Soy Toño, ¿te acuerdas de mí? Necesito tu ayuda. Hay gente del cartel escondida entre los turistas de la plaza. Toma este rifle con mira y sube al techo del portal.',
   'Escucha bien. Los del cartel tienen un tatuaje en el cuello y un arma en la cintura. Tienen que tener las dos cosas: hay turistas con tatuaje, y mis compañeros también llevan arma. Acerca la mira y ubícalos a todos. Todavía no puedes disparar: primero hay que ubicarlos, y yo te aviso.',
   'Ya los ubicaste a todos. Ahora sí, dispara. Cuando caiga el primero, los demás van a correr. No los dejes escapar.',
   'Buen trabajo. La plaza está a salvo. Quédate con el rifle, y desde hoy puedes subir a los techos.']),
 'tono6':('A man of about 45, an off-duty policeman, firm deep low voice, never high-pitched, calm, low and secretive as if telling a secret, then relieved and warm at the end.',
  ['Soy Toño, ¿te acuerdas de mí? Necesito tu ayuda. Hay gente del cartel escondida entre los turistas de la plaza. Toma este rifle con mira y sube al techo del portal.',
   'Escucha bien. Los del cartel tienen un tatuaje en el brazo izquierdo y un arma en la cintura. Tienen que tener las dos cosas: hay turistas con tatuaje, y mis compañeros también llevan arma.',
   'Esos son. Ahora derríbalos, uno por uno. Cuando caiga el primero, los demás van a correr.',
   'Buen trabajo. La plaza está a salvo. Quédate con el rifle, y desde hoy puedes subir a los techos.']),
 'courier':('A man of about 28, relaxed streetwise courier, medium-low voice, friendly and a little secretive, speaking low to somebody close to him.',
  ['Tengo cuatro encomiendas muy reservadas para cuatro clientes especiales. No las abras ni preguntes qué llevan. Toma mi mochila y, sobre todo, que no te vea la policía.',
   'Tengo un último cliente para ti, aquí nomás, en esta calle. Pero anda con cuidado: hay gente furiosa porque repartimos en su zona.']),
 'lucho':('A grown man of about 35, laid-back and cheerful, warm deep baritone, low pitch, never high-pitched, easygoing, steady volume, speaking to a friend in the street.',
  ['¡Buena, causa! ¿Tú eres el nuevo del Express?','Mejor así. ¡Bendiciones! El siguiente es en Santa Catalina, por la calle Moral.']),
 'luna':('A woman of about 27, a hippie artist, soft dreamy smiling voice, medium pitch, slow and sweet, never shrill, speaking to a friend.',
  ['¡Llegaste! Qué linda energía traes.','Paz, corazón. Ahora ve a la calle Jerusalén, hacia el este.']),
 'nando':('A man of about 35, a street musician, slightly hoarse baritone voice, tired but humorous, speaking to a friend.',
  ['Al fin, hermano. Ya me quedaba sin inspiración.','Está al fondo de Mercaderes. Ojo: conoce a todos los policías.']),
 'tono':('A man of about 45, an off-duty policeman, firm deep voice, calm, then low and secretive as if telling a secret.',
  ['Tranquilo, no corras. Soy policía, pero hoy es mi día libre.','Escucha: anoche vi hombres con túnicas entrar en la Catedral. Sin luces y sin ruido. Yo no te dije nada.']),
 'police':('A man of about 50 with a very deep, low, rough bass voice. A stern policeman, firm and serious, slow and heavy, with authority. Never high-pitched, never screaming.',
  ['Alto. Policía.','Policía. Manos arriba. ¿Qué llevas en esa mochila?']),
 'beto':('A man of about 60, deep raspy voice, calm and confident, a little amused, owner of an old café, unhurried but fluent, speaking to somebody at his bar.',
  ['Así que tú eres quien tumbó al carterista de un solo golpe. Pasa, te estaba esperando.',
   'Atrás del café hay un patio, y en el patio, un ring. Esta noche pelean El Zurdo, La Roca y El Rayo. Si los tumbas a los tres, el dinero es tuyo.',
   'Escucha bien: cúbrete cuando ataquen y responde enseguida. Si pierdes, te levantas y peleas otra vez contra el mismo. Aquí tienes los golpes.']),
 'admin':('A mature woman of 62 with a low, deep alto voice, low pitch, slightly husky, calm and kind, speaking at a normal volume to somebody in front of her, like an office manager. Never high-pitched, never shouting.',
  ['Hola, trabajo en la administración de la Catedral. Las palomas ensucian y dañan sus muros de sillar. Toma este rifle: necesitamos que nos ayudes a despejar la plaza de palomas. Pero ten mucho cuidado de no herir a nadie, o habrá problemas.',
   '¡Hey, gracias por la ayuda con las palomas! Aquí tienes tu recompensa.',
   'Oye, últimamente hay muchos carteristas en la plaza. Cerca de la pileta hay una turista: ve a ayudarla, por favor.']),
 'tourist':('A woman of about 30, natural warm voice, worried, speaking low and close to somebody in a plaza. Low, calm pitch, natural fluent pace, never high-pitched, never shrill.',
  ['Estoy de visita y ese hombre de rojo no deja de mirar mi bolso. ¿Me ayudas si intenta algo?',
   '¡Me robó el bolso! ¡Corre!',
   '¡Mi bolso, gracias! ¡Y qué golpe! Mi primo Beto organiza un círculo de peleas: estás en la lista. Búscalo en el café del Pasaje de la Catedral, detrás de la Catedral.']),
}
first,takes=int(sys.argv[2]),int(sys.argv[3]);model=load_model(str(here/'model'))
for name,k in [(n,k) for n in sys.argv[1].split(',') for k in range(first,first+takes)]:
    who,lines=CAST[name];out=here/name;out.mkdir(exist_ok=True)
    mx.random.seed(k*31)
    r=list(model.generate_voice_design(text='\n\n'.join(lines),language='spanish',instruct=who+ACCENT,max_tokens=640))
    a=np.concatenate([np.array(x.audio,dtype=np.float32).reshape(-1) for x in r]);sf.write(out/f'take{k}.wav',a,r[0].sample_rate);print(name,k,round(len(a)/r[0].sample_rate,1),flush=True)
