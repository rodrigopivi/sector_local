# Kimodo motion trial

Tools for generating resident motion from text with NVIDIA Kimodo SOMA-RP v1.2. They run offline. Weights, environment and generated clips stay outside the repository and the game.

- `pins.json`: code, weights, encoder and package versions, with hashes.
- `prompts.json`: prompts, seeds, lengths and step count.
- `generate.py`: `encode` turns the prompts into numbers with the 16 GB Llama encoder. `motion` generates four BVH files for one seed on the CPU.
- `correct.py`: optional. Runs NVIDIA's Intel-only foot cleanup under Rosetta. The trial did not need it.
- `import.mjs TAKES OUT`: measures and draws every take on the resident.
- `finish.mjs TAKES OUT take...`: plants the feet, closes one walking stride into a loop, compiles through GEN_41 and draws the result beside the approved clips. It writes the generated clips to `OUT/work`, so use a scratch folder.
- `adopt.mjs TAKES take...`: writes approved takes as pose sources for the GEN_41 library.
- `check.mjs`: tests the foot cleanup without any model.
