"""Generate the resident face photographs (ART_14).

Fictional people only: every face comes from a text prompt with a fixed seed,
with no photograph, identity or likeness as input. The model is
Tongyi-MAI/Z-Image-Turbo (Apache-2.0), run locally through mflux on Apple
silicon. FLUX.1-schnell was the first choice but is gated for this account.

  uv venv -p 3.12 qa-output/ART_14/venv
  VIRTUAL_ENV=qa-output/ART_14/venv uv pip install mflux pillow numpy opencv-python-headless mediapipe
  qa-output/ART_14/venv/bin/python tools/residents/faces.py qa-output/ART_14/faces [first] [last]

Writes NN.png and faces.json (prompt, seed and settings for each face).
"""
import json, os, sys, time

MODEL, STEPS, SIZE, QUANTIZE = 'z-image-turbo', 9, 768, 8

TEMPLATE = ('Frontal ID passport photograph of a fictional {who}. Face perfectly centered, level and '
            'symmetric, looking straight into the camera, neutral relaxed expression, mouth closed, both ears '
            'visible, {hair}. Flat soft even studio lighting from the front with no shadows and no specular '
            'highlights, plain light grey background. Natural realistic skin texture with pores, {skin}, '
            'no glasses, no jewellery, no hat. Head and top of the neck fill the frame.')

# sex: 0 female, 1 male. age in years. Ancestry mixes for the body model:
# Arequipa residents are mostly mestizo and Andean (Quechua, Aymara), with
# European-descended, Afro-Peruvian and Japanese-Peruvian minorities.
PEOPLE = [
    (1, 45, 'mestizo', '45-year-old Peruvian mestizo man from Arequipa', 'short black hair combed back', 'light stubble'),
    (0, 23, 'mestizo', '23-year-old Peruvian mestiza university student from Arequipa', 'long dark brown hair tied back in a low ponytail', 'no makeup'),
    (1, 68, 'andean', '68-year-old Quechua man from the Arequipa highlands with a weathered sun-tanned face and deep wrinkles', 'short grey and black hair', 'sun-damaged skin'),
    (0, 72, 'andean', '72-year-old Quechua grandmother from Arequipa with deep wrinkles and a sun-tanned face', 'grey hair parted in the middle and tied back in two braids', 'weathered skin'),
    (1, 31, 'mestizo', '31-year-old Peruvian man from Arequipa with a short neat black beard', 'short black hair with a fade', 'healthy skin'),
    (0, 38, 'criolla', '38-year-old Peruvian woman of Spanish descent from Arequipa with fair skin', 'shoulder-length chestnut hair tucked behind the ears', 'light freckles'),
    (1, 55, 'criollo', '55-year-old Peruvian man of European descent from Arequipa with a full grey moustache', 'receding grey hair', 'fair skin with age spots'),
    (0, 19, 'andean', '19-year-old Aymara young woman from southern Peru with rounded cheeks', 'straight black hair pulled back tightly', 'smooth brown skin'),
    (1, 24, 'afro', '24-year-old Afro-Peruvian man from Lima', 'very short black curly hair', 'dark brown skin'),
    (0, 50, 'mestizo', '50-year-old Peruvian mestiza market vendor from Arequipa, slightly heavy-set with a round face', 'black hair with some grey pulled back in a bun', 'tanned skin with fine lines'),
    (1, 80, 'mestizo', '80-year-old Peruvian man from Arequipa, thin face, very wrinkled', 'thin white hair combed back', 'thin aged skin with age spots'),
    (0, 29, 'nikkei', '29-year-old Japanese-Peruvian woman from Arequipa', 'black hair in a low bun', 'light skin'),
    (1, 40, 'andean', '40-year-old Quechua man from Arequipa with high cheekbones and a broad nose', 'short straight black hair', 'brown skin'),
    (0, 61, 'criolla', '61-year-old Peruvian woman of European descent from Arequipa', 'short silver hair', 'fair skin with wrinkles around the eyes'),
    (1, 19, 'mestizo', '19-year-old Peruvian young man from Arequipa, slim face', 'short messy black hair', 'a few acne marks'),
    (0, 45, 'afro', '45-year-old Afro-Peruvian woman', 'black curly hair pulled back', 'dark brown skin'),
    (1, 35, 'mestizo', '35-year-old heavy-set Peruvian man from Arequipa with a round full face and double chin', 'short black hair', 'tanned skin, stubble'),
    (0, 33, 'mestizo', '33-year-old Peruvian mestiza woman from Arequipa', 'dark wavy hair tied back', 'light brown skin'),
    (1, 62, 'andean', '62-year-old Aymara farmer from southern Peru with a sun-darkened weathered face', 'short black hair going grey', 'deep sun wrinkles'),
    (0, 26, 'criolla', '26-year-old Peruvian woman from Arequipa with light brown hair and green-brown eyes', 'light brown hair pulled back', 'fair skin'),
    (1, 50, 'nikkei', '50-year-old Japanese-Peruvian man', 'short black and grey hair', 'light skin'),
    (0, 82, 'mestizo', '82-year-old Peruvian grandmother from Arequipa with a very wrinkled kind face', 'white hair pulled back in a bun', 'thin aged skin'),
    (1, 27, 'andean', '27-year-old Quechua young man from Cusco', 'short black hair', 'brown skin with ruddy cheeks'),
    (0, 55, 'andean', '55-year-old Quechua woman from Arequipa with a broad face', 'black hair with grey streaks in two braids behind the shoulders', 'sun-tanned skin'),
    (1, 72, 'criollo', '72-year-old Peruvian gentleman of Spanish descent from Arequipa with a neat white beard', 'white hair', 'fair skin with wrinkles'),
    (0, 41, 'mestizo', '41-year-old heavy-set Peruvian woman from Arequipa with full cheeks', 'black hair tied back', 'brown skin'),
    (1, 22, 'criollo', '22-year-old Peruvian man of mixed European descent from Arequipa', 'short wavy brown hair', 'light skin, light stubble'),
    (0, 17, 'mestizo', '17-year-old Peruvian teenage girl from Arequipa', 'long black hair in a ponytail', 'smooth skin'),
    (1, 58, 'mestizo', '58-year-old Peruvian taxi driver from Arequipa with a thick black moustache and a fleshy face', 'thinning black hair', 'tanned skin'),
    (0, 66, 'mestizo', '66-year-old Peruvian woman from Arequipa', 'dyed dark brown hair in a short bob', 'wrinkles and laugh lines'),
    (1, 37, 'afro', '37-year-old Afro-Peruvian man with a short beard', 'shaved head', 'dark skin'),
    (0, 48, 'nikkei', '48-year-old Japanese-Peruvian woman', 'shoulder-length black hair tucked behind the ears', 'light skin'),
    (1, 46, 'andean', '46-year-old heavy-set Andean Peruvian man with a broad round face', 'short black hair', 'brown skin, light stubble'),
    (0, 30, 'andean', '30-year-old Quechua woman from Puno', 'black hair in two long braids', 'brown skin with rosy cheeks'),
    (1, 65, 'mestizo', '65-year-old Peruvian man from Arequipa, bald on top', 'grey hair on the sides only', 'tanned wrinkled skin, grey stubble'),
    (0, 21, 'criolla', '21-year-old Peruvian woman from Arequipa with dark blond hair', 'dark blond hair tied back', 'fair skin with light freckles'),
    (1, 43, 'criollo', '43-year-old Peruvian man from Arequipa with dark eyebrows and a strong jaw', 'short dark brown hair with grey at the temples', 'olive skin, five o\'clock shadow'),
    (0, 58, 'afro', '58-year-old Afro-Peruvian woman with a round face', 'short grey curly hair', 'dark brown skin'),
    (1, 33, 'nikkei', '33-year-old Japanese-Peruvian man', 'short black hair', 'light skin'),
    (0, 75, 'andean', '75-year-old Aymara grandmother with a deeply lined sun-darkened face', 'grey hair in braids', 'very weathered skin'),
    (1, 10, 'mestizo', '10-year-old Peruvian schoolboy in a blue collared school shirt', 'short dark hair', 'warm brown skin'),
    (0, 9, 'andean', '9-year-old Peruvian schoolgirl from Arequipa in a red sweater', 'black hair tied back', 'rosy brown cheeks'),
]

def prompt(person):
    sex, age, ancestry, who, hair, skin = person
    return TEMPLATE.format(who=who, hair=hair, skin=skin)

def main():
    out = sys.argv[1]
    first = int(sys.argv[2]) if len(sys.argv) > 2 else 0
    last = int(sys.argv[3]) if len(sys.argv) > 3 else len(PEOPLE)
    os.makedirs(out, exist_ok=True)
    from mflux.models.common.config.model_config import ModelConfig
    from mflux.models.z_image.variants.z_image import ZImage
    model = ZImage(model_config=ModelConfig.from_name(MODEL), quantize=QUANTIZE)
    meta_path = os.path.join(out, 'faces.json')
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    for i in range(first, last):
        person = PEOPLE[i]
        path = os.path.join(out, f'{i:02d}.png')
        seed = 100 + i
        if not os.path.exists(path):
            t = time.time()
            image = model.generate_image(seed=seed, prompt=prompt(person), width=SIZE, height=SIZE, num_inference_steps=STEPS)
            image.image.save(path)
            print(f'{i:02d} {time.time() - t:.1f}s', flush=True)
        meta[f'{i:02d}'] = dict(sex=person[0], age=person[1], ancestry=person[2], prompt=prompt(person), seed=seed,
                                model='Tongyi-MAI/Z-Image-Turbo', licence='Apache-2.0', steps=STEPS, size=SIZE,
                                quantize=QUANTIZE, runner='mflux')
        json.dump(meta, open(meta_path, 'w'), indent=1)

if __name__ == '__main__':
    main()
