import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'

// Synthetic geometry only. Running the suite never requires a CAD installation.
const probe = (mutation='') => spawnSync('python3', ['-B', '-c', `
from tools.geo.audit.inspect_dwg import audit
import io
data = dict(created_by='fixture', FILEHEADER=dict(version='AC1027'),
 HEADER=dict(EXTMIN=[], EXTMAX=[], INSUNITS=0), OBJECTS=[
 dict(object='LAYER',handle=[1],name='curvas1'),
 dict(object='LAYER',handle=[2],name='Plaza de Armas'),
 dict(object='LAYER',handle=[3],name='texto cota'),
 dict(entity='SPLINE',handle=[10],layer=[1],fit_pts=[[1,2,0]]),
 dict(entity='LWPOLYLINE',handle=[11],layer=[2],points=[[3,4]]),
 dict(entity='TEXT',layer=[3],text_value='2 350')])
tags = [0,'SPLINE',5,'A',8,'curvas1',11,1,21,2,31,0,
        0,'LWPOLYLINE',5,'B',8,'Plaza de Armas',10,3,20,4]
${mutation}
print(audit(data,io.StringIO(chr(10).join(map(str,tags))))['contour_z_counts'])
`], {encoding:'utf8'})

test('separate flat geometry from height text and recognize genuine elevation',()=>{
  for(const z of [0,2351]){
    const result=probe(`tags[11]=data['OBJECTS'][3]['fit_pts'][0][2]=${z}`)
    assert.equal(result.status,0,result.stderr)
    assert.equal(result.stdout.trim(),`Counter({${z}: 1})`)
  }
})
test('reject altered points and missing DXF entities',()=>{
  assert.match(probe('tags[11]=4').stderr,/coordinate mismatch/)
  assert.match(probe('tags=tags[:12]').stderr,/handles missing/)
})
