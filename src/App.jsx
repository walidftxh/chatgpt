import { useEffect, useMemo, useState } from 'react'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Radar, RadarChart, PolarGrid, PolarAngleAxis } from 'recharts'

const STORAGE_KEY = 'dreambody_tracker_v1'

const defaultState = {
  profile: {
    height: '', weight: '', goalWeight: '', age: '', sex: 'Homme', level: 'debutant', goal: 'perte_gras', startDate: '', targetDate: '',
  },
  entries: { weight: [], calories: [], proteins: [], water: [], sleep: [], steps: [], mood: [], energy: [], photos: [], measurements: [], workouts: [], habits: [] },
  meals: { breakfast: [], lunch: [], dinner: [], snack: [] },
  program: [],
}

const quotes = ['La discipline bat la motivation.', 'Chaque répétition te rapproche du rêve.', 'Ton futur toi te remerciera.', 'Régularité > perfection.']

const exerciseTemplates = {
  debutant: ['Squat poids du corps', 'Pompes inclinées', 'Rowing élastique', 'Gainage'],
  intermediaire: ['Back squat', 'Développé couché', 'Tractions', 'Soulevé de terre jambes tendues'],
  avance: ['Front squat', 'Développé militaire', 'Tractions lestées', 'Hip thrust lourd'],
}

const formatDate = () => new Date().toISOString().slice(0, 10)

export default function App() {
  const [data, setData] = useState(() => JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') || defaultState)
  const [foodInput, setFoodInput] = useState({ meal: 'breakfast', label: '', calories: '', proteins: '' })

  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(data)), [data])

  const caloriesGoal = useMemo(() => {
    const w = Number(data.profile.weight || 0)
    const base = w * 30
    if (data.profile.goal === 'perte_gras') return Math.max(1200, Math.round(base - 400))
    if (data.profile.goal === 'prise_muscle') return Math.round(base + 300)
    return Math.round(base)
  }, [data.profile])

  const proteinGoal = useMemo(() => Math.round(Number(data.profile.weight || 0) * 1.8), [data.profile.weight])
  const today = formatDate()

  const latest = (key) => data.entries[key].findLast((x) => x.date === today)?.value || 0
  const todayCalories = Object.values(data.meals).flat().filter((m) => m.date === today).reduce((a, b) => a + Number(b.calories), 0)
  const todayProteins = Object.values(data.meals).flat().filter((m) => m.date === today).reduce((a, b) => a + Number(b.proteins), 0)

  const discipline = Math.min(100,
    (todayCalories > 0 ? 15 : 0) + (todayProteins >= proteinGoal * 0.8 ? 15 : 0) + (latest('water') >= 2 ? 10 : 0) + (latest('steps') >= 8000 ? 20 : 0) + (latest('sleep') >= 7 ? 20 : 0) + (data.entries.workouts.findLast((w) => w.date === today)?.done ? 20 : 0),
  )

  const streak = useMemo(() => {
    let s = 0
    const days = new Set(data.entries.habits.filter((h) => h.completed).map((h) => h.date))
    let d = new Date()
    for (;;) {
      const key = d.toISOString().slice(0, 10)
      if (!days.has(key)) break
      s += 1
      d.setDate(d.getDate() - 1)
    }
    return s
  }, [data.entries.habits])

  const addEntry = (key, value) => {
    if (value === '' || Number.isNaN(Number(value))) return
    setData((prev) => ({ ...prev, entries: { ...prev.entries, [key]: [...prev.entries[key].filter((x) => x.date !== today), { date: today, value: Number(value) }] } }))
  }

  const generateProgram = () => {
    const list = exerciseTemplates[data.profile.level] || exerciseTemplates.debutant
    const program = Array.from({ length: 4 }).map((_, idx) => ({ day: `Jour ${idx + 1}`, exercises: list.map((name) => ({ name, sets: 3 + Math.floor(idx / 2), reps: data.profile.goal === 'prise_muscle' ? '6-10' : '10-15', rest: '90 sec', done: false })) }))
    setData((p) => ({ ...p, program }))
  }

  const submitFood = () => {
    const { meal, label, calories, proteins } = foodInput
    if (!label || !calories || !proteins) return
    setData((p) => ({ ...p, meals: { ...p.meals, [meal]: [...p.meals[meal], { date: today, label, calories: Number(calories), proteins: Number(proteins) }] } }))
    setFoodInput({ meal, label: '', calories: '', proteins: '' })
  }

  const progressPct = (() => {
    const start = Number(data.profile.weight || 0)
    const goal = Number(data.profile.goalWeight || 0)
    const current = Number(data.entries.weight.at(-1)?.value || start)
    const denom = Math.abs(goal - start) || 1
    return Math.min(100, Math.max(0, Math.round((Math.abs(current - start) / denom) * 100)))
  })()

  return <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
    <h1 className="text-3xl font-bold mb-1">DreamBody Tracker</h1><p className="text-slate-400 mb-6">Transformation physique intelligente.</p>
    <div className="grid lg:grid-cols-3 gap-4">
      <section className="card lg:col-span-1 space-y-3">
        <h2 className="font-semibold text-cyan-300">Profil</h2>
        {Object.entries({ height:'Taille (cm)', weight:'Poids actuel', goalWeight:'Poids objectif', age:'Âge', startDate:'Date de départ', targetDate:'Date objectif' }).map(([k,l]) => <input key={k} className="input" placeholder={l} type={k.includes('Date')?'date':'number'} value={data.profile[k]} onChange={(e)=>setData(p=>({...p,profile:{...p.profile,[k]:e.target.value}}))} />)}
        <select className="input" value={data.profile.sex} onChange={(e)=>setData(p=>({...p,profile:{...p.profile,sex:e.target.value}}))}><option>Homme</option><option>Femme</option></select>
        <select className="input" value={data.profile.level} onChange={(e)=>setData(p=>({...p,profile:{...p.profile,level:e.target.value}}))}><option value="debutant">Débutant</option><option value="intermediaire">Intermédiaire</option><option value="avance">Avancé</option></select>
        <select className="input" value={data.profile.goal} onChange={(e)=>setData(p=>({...p,profile:{...p.profile,goal:e.target.value}}))}><option value="perte_gras">Perte de gras</option><option value="prise_muscle">Prise de muscle</option><option value="recomposition">Recomposition</option></select>
        <button className="btn w-full" onClick={generateProgram}>Générer programme</button>
      </section>

      <section className="card lg:col-span-2">
        <h2 className="font-semibold text-cyan-300 mb-3">Dashboard du jour</h2>
        <div className="grid md:grid-cols-3 gap-3 text-sm">
          {[
            ['Calories restantes', caloriesGoal - todayCalories], ['Protéines', `${todayProteins}/${proteinGoal} g`], ['Eau', `${latest('water')} L`], ['Pas', latest('steps')], ['Sommeil', `${latest('sleep')} h`], ['Discipline', `${discipline}/100`], ['Streak', `${streak} jours`], ['Progression', `${progressPct}%`], ['Message', quotes[Math.floor(Math.random()*quotes.length)]],
          ].map(([k,v]) => <div key={k} className="rounded-xl bg-slate-800 p-3"><p className="text-slate-400">{k}</p><p className="font-semibold">{v}</p></div>)}
        </div>
      </section>

      <section className="card lg:col-span-2">
        <h2 className="font-semibold text-cyan-300 mb-3">Trackers rapides</h2>
        <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-2">
          {['weight','water','sleep','steps','calories','proteins','mood','energy'].map((k)=><div key={k}><p className="text-xs capitalize mb-1">{k}</p><input className="input" type="number" onBlur={(e)=>addEntry(k,e.target.value)} placeholder="Valeur du jour"/></div>)}
        </div>
      </section>

      <section className="card">
        <h2 className="font-semibold text-cyan-300 mb-3">Nutrition</h2>
        <select className="input mb-2" value={foodInput.meal} onChange={(e)=>setFoodInput(p=>({...p,meal:e.target.value}))}><option value="breakfast">Petit-déjeuner</option><option value="lunch">Déjeuner</option><option value="dinner">Dîner</option><option value="snack">Collation</option></select>
        <input className="input mb-2" placeholder="Aliment" value={foodInput.label} onChange={(e)=>setFoodInput(p=>({...p,label:e.target.value}))}/>
        <input className="input mb-2" placeholder="Calories" type="number" value={foodInput.calories} onChange={(e)=>setFoodInput(p=>({...p,calories:e.target.value}))}/>
        <input className="input mb-2" placeholder="Protéines" type="number" value={foodInput.proteins} onChange={(e)=>setFoodInput(p=>({...p,proteins:e.target.value}))}/>
        <button className="btn w-full" onClick={submitFood}>Ajouter repas</button>
      </section>

      <section className="card lg:col-span-3">
        <h2 className="font-semibold text-cyan-300 mb-3">Progression</h2>
        <div className="grid lg:grid-cols-2 gap-4 h-72">
          <ResponsiveContainer width="100%" height="100%"><LineChart data={data.entries.weight}><XAxis dataKey="date" hide/><YAxis/><Tooltip/><Line type="monotone" dataKey="value" stroke="#22d3ee" strokeWidth={3} dot={false}/></LineChart></ResponsiveContainer>
          <ResponsiveContainer width="100%" height="100%"><RadarChart data={[{subject:'Sport',A:latest('steps')/100},{subject:'Hydratation',A:latest('water')*20},{subject:'Sommeil',A:latest('sleep')*12},{subject:'Prot',A:Math.min(100,(todayProteins/(proteinGoal||1))*100)},{subject:'Discipline',A:discipline}]}><PolarGrid/><PolarAngleAxis dataKey="subject"/><Radar dataKey="A" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.45}/></RadarChart></ResponsiveContainer>
        </div>
      </section>

      <section className="card lg:col-span-3">
        <h2 className="font-semibold text-cyan-300 mb-3">Programme & habitudes</h2>
        <div className="grid md:grid-cols-2 gap-3">
          <div>{data.program.length===0 ? <p className="text-slate-400">Aucun programme pour le moment.</p> : data.program.map((d)=><div key={d.day} className="mb-3 rounded-xl bg-slate-800 p-3"><p className="font-semibold">{d.day}</p>{d.exercises.map((e,i)=><p key={i} className="text-sm text-slate-300">{e.name} — {e.sets}x{e.reps} ({e.rest})</p>)}</div>)}</div>
          <div className="space-y-2">{['Sport','Alimentation','Sommeil','Étirements'].map((h)=><button key={h} className="input text-left" onClick={()=>setData(p=>({...p,entries:{...p.entries,habits:[...p.entries.habits,{date:today,habit:h,completed:true}]}}))}>✅ {h}</button>)}<p className="text-slate-400 text-sm">Mode discipline: {streak===0?'activé':'stable'}.</p></div>
        </div>
      </section>
    </div>
  </div>
}
