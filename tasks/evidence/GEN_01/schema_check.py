"""Independent audit of the published JSON Schema. Requires jsonschema 4.x (development only)."""
import copy
import json
from pathlib import Path

from jsonschema import Draft202012Validator

content = Path(__file__).resolve().parents[3] / 'content'
fixtures = content / 'fixtures/gen01'
schema = json.loads((content / 'schema/pack.v1.schema.json').read_text())
Draft202012Validator.check_schema(schema)
validator = Draft202012Validator(schema)
pilot = json.loads((fixtures / 'mercaderes.json').read_text())
validator.validate(pilot)
validator.validate(json.loads((fixtures / 'delta.json').read_text()))


def locations(errors):
    for error in errors:
        if error.context:
            yield from locations(error.context)
        else:
            path = ''.join('/' + str(key) for key in error.absolute_path)
            if error.validator == 'additionalProperties':
                for key in error.instance.keys() - error.schema['properties'].keys():
                    yield path + '/' + key
            else:
                yield path


cases = json.loads((fixtures / 'invalid.json').read_text())
for case in cases:
    pack = copy.deepcopy(pilot)
    target = pack
    keys = case['path'][1:].split('/')
    for key in keys[:-1]:
        target = target[int(key) if isinstance(target, list) else key]
    target[int(keys[-1]) if isinstance(target, list) else keys[-1]] = case['value']
    paths = set(locations(validator.iter_errors(pack)))
    expected = case.get('at', case['path'])
    if (expected not in paths if case['error'] == 'schema' else bool(paths)):
        raise ValueError((case, paths))

print(f'Draft 2020-12 passed for two cities and {len(cases)} structural/semantic distinctions')
