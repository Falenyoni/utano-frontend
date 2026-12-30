import test from 'node:test'
import assert from 'node:assert/strict'
import { accessiblePrimary, DEFAULT_PRIMARY } from '../src/shared/lib/branding/colors.ts'
import { localDateISO } from '../src/shared/lib/dates/localDate.ts'
import { dashboardAccess, APPOINTMENT_STATUSES } from '../src/app/dashboardModel.ts'

function contrastWithWhite(hex) {
  const rgb = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255)
  const l = rgb.map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[0.2126,0.7152,0.0722][i],0)
  return 1.05/(l+0.05)
}
test('tenant action colours retain readable contrast', () => {
  for (const color of ['#ffffff','#ffff00','#aaffaa','#ff5555','#0f766e','#123456',null,'invalid']) {
    assert.ok(contrastWithWhite(accessiblePrimary(color)) >= 4.5)
  }
  assert.equal(accessiblePrimary('invalid'),DEFAULT_PRIMARY)
  assert.equal(accessiblePrimary('#123456'),'#123456')
})
test('local calendar date is independent of the UTC day', () => {
  assert.equal(localDateISO(new Date(2026,11,30,0,5)),'2026-12-30')
  assert.equal(localDateISO(new Date(2027,0,1,23,59)),'2027-01-01')
})
test('dashboard queries respect permissions and enabled features', () => {
  const permits = new Set(['appointments.view','billing.view','triage.create'])
  const features = new Set(['clinical_notes'])
  assert.deepEqual(dashboardAccess(p=>permits.has(p),f=>features.has(f)),{patients:false,appointments:true,clinical:true,billing:false,inventory:false})
  assert.deepEqual(dashboardAccess(()=>false,()=>true),{patients:false,appointments:false,clinical:false,billing:false,inventory:false})
})
test('appointment status counts distinguish booked and checked-in', () => {
  assert.equal(APPOINTMENT_STATUSES.length,7)
  assert.equal(APPOINTMENT_STATUSES[2].status,'CheckedIn')
  assert.equal(APPOINTMENT_STATUSES.find(s=>s.status==='Scheduled').label,'Scheduled')
  assert.equal(new Set(APPOINTMENT_STATUSES.map(s=>s.status)).size,7)
})
