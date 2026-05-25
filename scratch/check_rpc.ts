
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  'https://api.aasaanop.com',
  'any-key' // We don't need a real key just to see the error type or if it's reachable
)

async function checkFunctions() {
  const { error: err1 } = await supabase.rpc('get_todays_appointments', { p_clinic_id: '00000000-0000-0000-0000-000000000000' })
  console.log('get_todays_appointments:', err1?.message || 'OK')

  const { error: err2 } = await supabase.rpc('get_clinic_dashboard_stats', { p_clinic_id: '00000000-0000-0000-0000-000000000000' })
  console.log('get_clinic_dashboard_stats:', err2?.message || 'OK')
}

checkFunctions()
