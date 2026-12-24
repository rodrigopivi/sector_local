"""DCC_06. The parts that the seven house types repeat. Run by tools/blender/kit/build.mjs."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import windows  # noqa: E402,F401  isort:skip
import doors  # noqa: E402,F401  isort:skip
import tops  # noqa: E402,F401  isort:skip
import gallery  # noqa: E402,F401  isort:skip
from detail import write  # noqa: E402

write()
