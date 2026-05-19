'use client';

import { Canvas } from '@react-three/fiber';
import { Environment, Float, Sparkles } from '@react-three/drei';
import Earth from './Earth';
import { Activity, ShieldAlert, Cpu } from 'lucide-react';

export default function Hero3D() {
  return (
    <div className="relative w-full h-full min-h-screen overflow-hidden bg-[#0a0a0f] text-slate-200">
      
      {/* --- Requirement 1: 3D Earth Background (<Canvas>) --- */}
      {/* Full-screen, absolute-positioned WebGL canvas strictly in the background */}
      <div className="absolute inset-0 z-0 pointer-events-auto">
        <Canvas camera={{ position: [0, 0, 7], fov: 45 }}>
          {/* Ambient lighting and directional light for depth */}
          <ambientLight intensity={0.2} />
          <directionalLight position={[10, 10, 5]} intensity={1.5} color="#06b6d4" />
          <directionalLight position={[-10, -10, -5]} intensity={0.5} color="#7c3aed" />
          
          <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.5}>
            <Earth />
          </Float>

          {/* Floating glowing particles for extra high-tech aesthetic */}
          <Sparkles count={200} scale={10} size={2} speed={0.4} color="#a855f7" opacity={0.3} />
          
          <Environment preset="city" />
        </Canvas>
      </div>

      {/* --- Requirement 3: Glassmorphism Ambient Light Orbs --- */}
      {/* Highly blurred, colorful glowing orbs behind the glass card but in front of 3D canvas */}
      <div className="absolute top-1/3 left-1/4 w-96 h-96 bg-purple-600/40 rounded-full blur-[100px] z-0 mix-blend-screen animate-pulse pointer-events-none" />
      <div className="absolute bottom-1/3 right-1/4 w-96 h-96 bg-cyan-600/30 rounded-full blur-[100px] z-0 mix-blend-screen animate-pulse pointer-events-none" style={{ animationDelay: '2s' }} />

      {/* --- Requirement 3: The Glassmorphism UI Overlay --- */}
      {/* Overlay container centered on the screen */}
      <div className="relative z-10 flex flex-col items-center justify-center w-full min-h-screen p-6 pointer-events-none">
        
        {/* The Glass CSS Card */}
        <div className="pointer-events-auto w-full max-w-lg p-8 rounded-3xl"
             style={{
               // True glassmorphism requirements
               backdropFilter: 'blur(16px)',
               backgroundColor: 'rgba(26, 29, 36, 0.4)', // bg-[#1A1D24]/40
               border: '1px solid rgba(255, 255, 255, 0.1)', // 1px semi-transparent white border
               boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.1), 0 20px 40px rgba(0,0,0,0.4)', // inner shadow & top highlight simulated
             }}>
          
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-3">
              <span className="relative flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 shadow-[0_0_15px_#10b981]"></span>
              </span>
              Intelligence Plane
            </h2>
            <span className="text-xs font-bold tracking-widest px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              OPTIMAL
            </span>
          </div>

          <p className="text-slate-300 text-sm leading-relaxed mb-8">
            The Autonomous API Healing Platform is online. Telemetry streams are active and the ML models are continuously monitoring for anomalous patterns and configuration drift.
          </p>

          <div className="grid grid-cols-2 gap-5">
            <div className="p-5 rounded-2xl bg-black/30 border border-white/5">
              <div className="flex items-center gap-2 mb-2">
                <Activity size={16} className="text-cyan-400" />
                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Services</p>
              </div>
              <p className="text-4xl font-bold text-white">4</p>
              <p className="text-xs text-cyan-400 mt-2 flex items-center gap-1">+12% traffic</p>
            </div>
            
            <div className="p-5 rounded-2xl bg-black/30 border border-white/5">
              <div className="flex items-center gap-2 mb-2">
                <ShieldAlert size={16} className="text-purple-400" />
                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Healed</p>
              </div>
              <p className="text-4xl font-bold text-white">12</p>
              <p className="text-xs text-purple-400 mt-2 flex items-center gap-1">0 active incidents</p>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-white/10 flex justify-between items-center">
             <div className="flex items-center gap-2 text-xs text-slate-400">
               <Cpu size={14} />
               <span>Gemini 2.5 Flash • LangGraph</span>
             </div>
             <button className="px-6 py-2.5 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 transition-all shadow-[0_0_20px_rgba(124,58,237,0.3)] hover:shadow-[0_0_25px_rgba(124,58,237,0.5)] cursor-pointer">
               Enter Dashboard →
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}
