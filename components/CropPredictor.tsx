
import React, { useState, useEffect } from 'react';
import { 
  Sprout, TrendingUp, Loader2, Sparkles, 
  Droplets, FlaskConical, CloudRain, 
  ArrowUpRight, ShieldCheck, Activity,
  Maximize2, Beaker, LayoutGrid, Layers,
  IndianRupee, Database, BrainCircuit, 
  Gauge, Thermometer, Waves, Calendar
} from 'lucide-react';
import { predictCrops, getMLInference } from '../services/geminiService';
import { FarmerProfile, PredictedCrop, Language, MLFeatureInputs, MLPrediction } from '../types';
import { GlobalEnv } from '../App';
import { TRANSLATIONS } from '../constants';

interface Props {
  profile: FarmerProfile;
  language: Language;
  globalEnv: GlobalEnv;
  onEnvUpdate: (updates: Partial<GlobalEnv>) => void;
}

const CropPredictor: React.FC<Props> = ({ profile, language, globalEnv, onEnvUpdate }) => {
  const [activeMode, setActiveMode] = useState<'standard' | 'neural'>('standard');
  const [predictions, setPredictions] = useState<PredictedCrop[]>([]);
  const [mlResult, setMlResult] = useState<MLPrediction | null>(null);
  const [loading, setLoading] = useState(true);
  const [adjusting, setAdjusting] = useState(false);
  const t = TRANSLATIONS[language];
  
  // Kaggle Dataset Inspired Features
  const [features, setFeatures] = useState<MLFeatureInputs>({
    n: 45, p: 30, k: 25,
    temp: 28, humidity: 60,
    ph: 6.5, rainfall: 200
  });

  const runStandardInference = async () => {
    setLoading(true);
    const data = await predictCrops({ 
      ...profile, 
      nutrients: { n: features.n, p: features.p, k: features.k }, 
      envContext: { 
        season: globalEnv.season, 
        moistureBias: globalEnv.moistureBias, 
        tempBias: globalEnv.tempBias 
      } 
    });
    setPredictions(data);
    setLoading(false);
  };

  const runNeuralInference = async () => {
    setLoading(true);
    const data = await getMLInference(features, language);
    setMlResult(data);
    setLoading(false);
  };

  useEffect(() => {
    if (activeMode === 'standard') runStandardInference();
    else runNeuralInference();
  }, [profile, activeMode]);

  return (
    <div className="space-y-8 pb-32">
      <div className="bg-white p-8 md:p-12 rounded-[3.5rem] border border-slate-100 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-12 opacity-[0.03] pointer-events-none">
          <BrainCircuit size={240} />
        </div>
        
        <div className="relative z-10">
          <div className="flex flex-col md:flex-row justify-between items-start gap-8 mb-12">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500/10 rounded-full border border-emerald-500/20 text-[10px] font-black uppercase tracking-[0.2em] mb-6 text-emerald-600">
                <Sparkles size={12} className="animate-pulse" /> {activeMode === 'neural' ? t.neuralLab : t.precisionAgronomy}
              </div>
              <h2 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tighter leading-none mb-4">
                {t.optimizationCenter}
              </h2>
            </div>
            
            <div className="flex bg-slate-100 p-1.5 rounded-[1.5rem] border border-slate-200/50">
              <button 
                onClick={() => setActiveMode('standard')}
                className={`px-6 py-3 rounded-2xl font-black text-xs uppercase transition-all ${activeMode === 'standard' ? 'bg-white text-slate-900 shadow-md' : 'text-slate-500 hover:text-slate-700'}`}
              >
                {t.standard}
              </button>
              <button 
                onClick={() => setActiveMode('neural')}
                className={`px-6 py-3 rounded-2xl font-black text-xs uppercase transition-all flex items-center gap-2 ${activeMode === 'neural' ? 'bg-white text-slate-900 shadow-md' : 'text-slate-500 hover:text-slate-700'}`}
              >
                {t.neuralLab}
              </button>
            </div>
          </div>

          <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100 space-y-10">
             <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
               <SliderInput label="Nitrogen (N)" val={features.n} min={0} max={100} onChange={v => setFeatures({...features, n: v})} color="emerald" />
               <SliderInput label="Phosphorus (P)" val={features.p} min={0} max={100} onChange={v => setFeatures({...features, p: v})} color="blue" />
               <SliderInput label="Potassium (K)" val={features.k} min={0} max={100} onChange={v => setFeatures({...features, k: v})} color="amber" />
               <SliderInput label="Soil pH" val={features.ph} min={3} max={10} step={0.1} onChange={v => setFeatures({...features, ph: v})} color="indigo" />
             </div>

             {activeMode === 'neural' && (
               <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-8 border-t border-slate-200/50 animate-in fade-in slide-in-from-top-4">
                  <SliderInput label="Temperature (°C)" val={features.temp} min={0} max={50} onChange={v => setFeatures({...features, temp: v})} color="rose" />
                  <SliderInput label="Humidity (%)" val={features.humidity} min={0} max={100} onChange={v => setFeatures({...features, humidity: v})} color="sky" />
                  <SliderInput label="Rainfall (mm)" val={features.rainfall} min={0} max={1000} onChange={v => setFeatures({...features, rainfall: v})} color="cyan" />
               </div>
             )}

             <button 
              onClick={activeMode === 'standard' ? runStandardInference : runNeuralInference}
              className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-black transition-all shadow-xl flex items-center justify-center gap-3"
             >
               <Waves size={16} /> {t.recalibrate}
             </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-32 flex flex-col items-center justify-center text-center">
          <Loader2 className="animate-spin text-emerald-500 mb-8" size={80} />
          <p className="text-slate-400 font-bold uppercase tracking-widest text-xs animate-pulse">Running Neural Classification...</p>
        </div>
      ) : activeMode === 'standard' ? (
        <div className="grid grid-cols-1 gap-12">
          {predictions.map((crop, idx) => (
            <CropResultCard key={idx} crop={crop} t={t} />
          ))}
        </div>
      ) : mlResult ? (
        <div className="space-y-12 animate-in slide-in-from-bottom-8 duration-700">
           {/* ML Neural Dashboard */}
           <div className="bg-slate-900 p-12 rounded-[4rem] text-white shadow-2xl relative overflow-hidden">
              <div className="mesh-gradient absolute inset-0 opacity-20 pointer-events-none" />
              <div className="relative z-10 flex flex-col lg:flex-row justify-between gap-12">
                 <div className="max-w-xl">
                    <div className="flex items-center gap-3 mb-8">
                       <div className="p-4 bg-emerald-500 rounded-3xl shadow-lg"><BrainCircuit size={32} /></div>
                       <div>
                          <h3 className="text-4xl font-black tracking-tighter leading-none mb-1">{mlResult.crop}</h3>
                          <p className="text-emerald-400 font-black uppercase tracking-[0.3em] text-[10px]">{t.primaryClass}</p>
                       </div>
                    </div>
                    <div className="space-y-6">
                       <p className="text-slate-400 text-lg font-medium leading-relaxed italic">{mlResult.classificationPath}</p>
                       <div className="p-6 bg-white/5 border border-white/10 rounded-3xl flex items-center justify-between">
                          <span className="text-sm font-black uppercase tracking-widest text-slate-500">{t.marketViability}</span>
                          <span className="textxl font-black text-emerald-400">{mlResult.marketViability}</span>
                       </div>
                    </div>
                 </div>

                 <div className="w-full lg:w-64 flex flex-col items-center justify-center bg-white/5 border border-white/10 rounded-[3rem] p-10 backdrop-blur-md">
                    <div className="relative w-40 h-40 flex items-center justify-center">
                        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                           <circle cx="50" cy="50" r="44" stroke="rgba(255,255,255,0.05)" strokeWidth="8" fill="transparent" />
                           <circle 
                            cx="50" 
                            cy="50" 
                            r="44" 
                            stroke="#10b981" 
                            strokeWidth="8" 
                            fill="transparent" 
                            strokeDasharray="276.46" 
                            strokeDashoffset={276.46 - (276.46 * mlResult.confidence) / 100} 
                            strokeLinecap="round" 
                            className="transition-all duration-1000 ease-out" 
                           />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                           <span className="text-4xl font-black">{mlResult.confidence}%</span>
                           <span className="text-[9px] font-black uppercase tracking-widest opacity-50 mt-1">{t.confidence}</span>
                        </div>
                    </div>
                 </div>
              </div>
           </div>

           {/* Feature Deviance Grid */}
           <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-xl">
              <h4 className="text-2xl font-black text-slate-900 mb-10 flex items-center gap-4">
                 <Gauge className="text-emerald-500" /> {t.featureDeviance}
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                 {mlResult.optimalRanges.map((r, i) => (
                    <div key={i} className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 transition-all hover:shadow-xl hover:bg-white">
                       <div className="flex justify-between items-start mb-6">
                          <div>
                             <h5 className="text-lg font-black text-slate-900 leading-none mb-1">{r.feature}</h5>
                             <span className={`text-[9px] font-black uppercase tracking-widest ${
                                r.status === 'Optimal' ? 'text-emerald-500' : r.status === 'Sub-optimal' ? 'text-amber-500' : 'text-rose-500'
                             }`}>
                                {r.status}
                             </span>
                          </div>
                          <div className={`p-2 rounded-xl ${
                             r.status === 'Optimal' ? 'bg-emerald-50 text-emerald-500' : r.status === 'Sub-optimal' ? 'bg-amber-50 text-amber-500' : 'bg-rose-50 text-rose-500'
                          }`}>
                             <Activity size={18} />
                          </div>
                       </div>
                       <p className="text-sm font-bold text-slate-500 leading-relaxed italic">{r.value}</p>
                    </div>
                 ))}
              </div>
           </div>
        </div>
      ) : null}

      <div className="mt-12 p-8 bg-emerald-50/50 rounded-[3rem] border border-emerald-100/50 flex flex-col md:flex-row items-center gap-6 animate-in fade-in delay-500 duration-1000">
         <div className="p-4 bg-emerald-600 text-white rounded-2xl shadow-lg">
            <Database size={24} />
         </div>
         <div>
            <h4 className="text-sm font-black text-emerald-900 uppercase tracking-widest mb-1 flex items-center gap-2">
               Kaggle Grounded Intelligence
            </h4>
            <p className="text-xs text-emerald-700/80 font-medium leading-relaxed italic">
               Neural Lab uses the Kaggle "Crop Recommendation" feature-set to simulate high-accuracy classification. 
               Inputs map to specific biological clusters found in professional agricultural data pipelines.
            </p>
         </div>
      </div>
    </div>
  );
};

const SliderInput = ({ label, val, min, max, step = 1, onChange, color }: any) => {
  const colors: any = {
    emerald: 'accent-emerald-500',
    blue: 'accent-blue-500',
    amber: 'accent-amber-500',
    indigo: 'accent-indigo-500',
    rose: 'accent-rose-500',
    sky: 'accent-sky-500',
    cyan: 'accent-cyan-500'
  };
  return (
    <div className="space-y-4">
      <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex justify-between">
        <span>{label}</span>
        <span className="font-bold text-slate-900">{val}</span>
      </label>
      <input 
        type="range" 
        min={min} 
        max={max} 
        step={step} 
        value={val} 
        onChange={e => onChange(parseFloat(e.target.value))} 
        className={`w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer ${colors[color]}`} 
      />
    </div>
  );
};

const CropResultCard = ({ crop, t }: any) => {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="group bg-white rounded-[4rem] border border-slate-100 shadow-xl overflow-hidden hover:shadow-[0_40px_100px_-20px_rgba(0,0,0,0.1)] transition-all duration-700">
      <div className="p-8 md:p-12">
        <div className="flex flex-col lg:flex-row gap-12">
          <div className="flex flex-col items-center gap-6">
            <div className="relative w-52 h-52 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="44" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-slate-50" />
                <circle 
                  cx="50" 
                  cy="50" 
                  r="44" 
                  stroke="currentColor" 
                  strokeWidth="8" 
                  fill="transparent" 
                  strokeDasharray="276.46" 
                  strokeDashoffset={276.46 - (276.46 * crop.probability) / 100} 
                  className="text-emerald-500 transition-all duration-1000 ease-out" 
                  strokeLinecap="round" 
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-5xl font-black text-slate-900 tracking-tighter">{crop.probability}%</span>
                <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest mt-1">Suitability</span>
              </div>
            </div>
          </div>
          <div className="flex-1 space-y-10">
            <div>
              <h3 className="text-5xl font-black text-slate-900 tracking-tighter leading-none mb-4">{crop.name}</h3>
              <p className="text-xl text-slate-600 leading-relaxed font-medium italic">"{crop.why}"</p>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
              <DataPoint icon={<IndianRupee />} label={t.inputCost} val={crop.inputCostPerAcre} />
              <DataPoint icon={<ArrowUpRight />} label="Market ROI" val={crop.marketPriceForecast} />
              <DataPoint icon={<Calendar />} label="Harvesting" val={crop.harvestWindow} />
              <DataPoint icon={<ShieldCheck />} label="Resilience" val={`${crop.resilienceScore}/10`} />
            </div>
          </div>
        </div>
        <div className="mt-12 flex justify-center">
          <button 
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-4 px-10 py-5 bg-slate-900 text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-2xl hover:bg-black transition-all"
          >
            {expanded ? t.closeDetails : t.deepBlueprint} <Maximize2 size={18} />
          </button>
        </div>
      </div>
      {expanded && (
        <div className="bg-slate-50 p-12 border-t border-slate-100 animate-in slide-in-from-bottom-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div className="space-y-6">
              <h5 className="text-2xl font-black text-slate-900 flex items-center gap-3"><Activity className="text-emerald-500" /> {t.historicalTrend}</h5>
              <p className="text-slate-600 font-medium leading-relaxed italic">{crop.historicalTrend}</p>
            </div>
            <div className="space-y-6">
               <h5 className="text-2xl font-black text-slate-900 flex items-center gap-3"><Layers className="text-blue-500" /> {t.sowingMethod}</h5>
               <p className="text-slate-600 font-medium">{crop.sowingMethod} - {crop.idealSpacing}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const DataPoint = ({ icon, label, val }: any) => (
  <div className="space-y-2">
    <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
       {React.cloneElement(icon, { size: 14 })}
       {label}
    </div>
    <div className="text-lg font-black text-slate-800 leading-none">{val}</div>
  </div>
);

export default CropPredictor;
