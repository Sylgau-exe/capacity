'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ComposedChart, Line, ReferenceLine
} from 'recharts';
import { Download, Upload, Save, FolderOpen, Plus, Trash2 } from 'lucide-react';
import { Resource, Project, Scenario, ResourceCapacity, ProjectFeasibility, HiringRecommendation } from '@/lib/types';
import { defaultResources, defaultProjects, months, categories } from '@/lib/data';

export default function CapacityPlanner() {
  // State
  const [clientName, setClientName] = useState('Camions BL');
  const [resources, setResources] = useState<Resource[]>(defaultResources);
  const [projects, setProjects] = useState<Project[]>(defaultProjects);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedFunction, setSelectedFunction] = useState('ALL');
  const [selectedDepartment, setSelectedDepartment] = useState('ALL');
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [scenarioName, setScenarioName] = useState('');
  const [editingProject, setEditingProject] = useState<number | null>(null);

  const planningHorizon = 12;
  const departments = [...new Set(resources.map(r => r.department))];

  // Calculations
  const resourceCapacity: ResourceCapacity[] = useMemo(() => {
    return resources.map(r => ({
      ...r,
      hoursPerWeek: r.headcount * 40 * (r.percentAvailable / 100),
      hoursPerMonth: r.headcount * 40 * 4 * (r.percentAvailable / 100),
      monthlyCost: r.headcount * 40 * 4 * (r.percentAvailable / 100) * r.hourlyRate
    }));
  }, [resources]);

  const filteredResources = useMemo(() => {
    if (selectedDepartment === 'ALL') return resourceCapacity;
    return resourceCapacity.filter(r => r.department === selectedDepartment);
  }, [resourceCapacity, selectedDepartment]);

  const demandByMonth = useMemo(() => {
    const demand: Record<number, Record<string, number>> = {};
    for (let m = 0; m < planningHorizon; m++) {
      demand[m] = {};
      resources.forEach(r => { demand[m][r.function] = 0; });
    }
    projects.forEach(project => {
      const monthlyHours: Record<string, number> = {};
      Object.keys(project.resources).forEach(func => {
        monthlyHours[func] = project.resources[func] / project.duration;
      });
      for (let m = project.startMonth; m < project.startMonth + project.duration && m < planningHorizon; m++) {
        Object.keys(monthlyHours).forEach(func => {
          if (demand[m][func] !== undefined) demand[m][func] += monthlyHours[func];
        });
      }
    });
    return demand;
  }, [projects, resources, planningHorizon]);

  const gapAnalysis = useMemo(() => {
    const data: any[] = [];
    for (let m = 0; m < planningHorizon; m++) {
      const monthData: any = { month: months[m] };
      let totalCapacity = 0, totalDemand = 0;
      resourceCapacity.forEach(r => {
        const capacity = r.hoursPerMonth;
        const demand = demandByMonth[m][r.function] || 0;
        monthData[`${r.function}_capacity`] = Math.round(capacity);
        monthData[`${r.function}_demand`] = Math.round(demand);
        monthData[`${r.function}_gap`] = Math.round(capacity - demand);
        totalCapacity += capacity;
        totalDemand += demand;
      });
      monthData.totalCapacity = Math.round(totalCapacity);
      monthData.totalDemand = Math.round(totalDemand);
      monthData.totalGap = Math.round(totalCapacity - totalDemand);
      monthData.utilizationPercent = totalCapacity > 0 ? Math.round((totalDemand / totalCapacity) * 100) : 0;
      data.push(monthData);
    }
    return data;
  }, [resourceCapacity, demandByMonth, planningHorizon]);

  const projectFeasibility: ProjectFeasibility[] = useMemo(() => {
    return projects.map(project => {
      const issues: any[] = [];
      let feasible = true;
      for (let m = project.startMonth; m < project.startMonth + project.duration && m < planningHorizon; m++) {
        Object.keys(project.resources).forEach(func => {
          if (project.resources[func] === 0) return;
          const resource = resourceCapacity.find(r => r.function === func);
          if (resource) {
            const demand = demandByMonth[m][func];
            const capacity = resource.hoursPerMonth;
            if (demand > capacity) {
              feasible = false;
              if (!issues.find(i => i.func === func)) {
                issues.push({
                  func,
                  resourceName: resource.name,
                  month: months[m],
                  shortage: Math.round(demand - capacity),
                  demand: Math.round(demand),
                  capacity: Math.round(capacity)
                });
              }
            }
          }
        });
      }
      return {
        ...project,
        feasible,
        issues,
        estimatedCost: Object.keys(project.resources).reduce((sum, func) => {
          const resource = resourceCapacity.find(r => r.function === func);
          return sum + (resource ? project.resources[func] * resource.hourlyRate : 0);
        }, 0)
      };
    });
  }, [projects, resourceCapacity, demandByMonth, planningHorizon]);

  const hiringRecommendations: HiringRecommendation[] = useMemo(() => {
    const recommendations: HiringRecommendation[] = [];
    resourceCapacity.forEach(resource => {
      let maxShortage = 0, worstMonth = '';
      for (let m = 0; m < planningHorizon; m++) {
        const demand = demandByMonth[m][resource.function] || 0;
        const shortage = demand - resource.hoursPerMonth;
        if (shortage > maxShortage) { maxShortage = shortage; worstMonth = months[m]; }
      }
      if (maxShortage > 0) {
        const hoursPerPerson = 40 * 4 * (resource.percentAvailable / 100);
        const additionalNeeded = Math.ceil(maxShortage / hoursPerPerson);
        recommendations.push({
          function: resource.function,
          name: resource.name,
          department: resource.department,
          currentHeadcount: resource.headcount,
          additionalNeeded,
          peakShortageHours: Math.round(maxShortage),
          worstMonth,
          monthlyCostIncrease: additionalNeeded * hoursPerPerson * resource.hourlyRate
        });
      }
    });
    return recommendations.sort((a, b) => b.peakShortageHours - a.peakShortageHours);
  }, [resourceCapacity, demandByMonth, planningHorizon]);

  const filteredGapData = useMemo(() => {
    if (selectedFunction === 'ALL') {
      return gapAnalysis.map(d => ({
        month: d.month,
        capacity: d.totalCapacity,
        demand: d.totalDemand,
        utilization: d.utilizationPercent
      }));
    }
    return gapAnalysis.map(d => ({
      month: d.month,
      capacity: d[`${selectedFunction}_capacity`],
      demand: d[`${selectedFunction}_demand`],
      utilization: d[`${selectedFunction}_capacity`] > 0
        ? Math.round((d[`${selectedFunction}_demand`] / d[`${selectedFunction}_capacity`]) * 100)
        : 0
    }));
  }, [gapAnalysis, selectedFunction]);

  const feasibleProjects = projectFeasibility.filter(p => p.feasible);
  const atRiskProjects = projectFeasibility.filter(p => !p.feasible);

  // Export/Import functions
  const exportScenario = useCallback(() => {
    const scenario: Scenario = {
      id: Date.now().toString(),
      name: scenarioName || `${clientName} - ${new Date().toLocaleDateString('fr-CA')}`,
      clientName,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      resources,
      projects
    };
    const blob = new Blob([JSON.stringify(scenario, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `capacity-plan-${clientName.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setShowSaveModal(false);
    setScenarioName('');
  }, [clientName, resources, projects, scenarioName]);

  const importScenario = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const scenario: Scenario = JSON.parse(e.target?.result as string);
        setClientName(scenario.clientName);
        setResources(scenario.resources);
        setProjects(scenario.projects);
        alert(`Scénario "${scenario.name}" chargé avec succès!`);
      } catch (err) {
        alert('Erreur: Fichier JSON invalide');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  }, []);

  const addResource = () => {
    const newId = Math.max(...resources.map(r => r.id), 0) + 1;
    setResources([...resources, {
      id: newId,
      name: 'Nouvelle fonction',
      function: `F${newId}`,
      headcount: 1,
      percentAvailable: 20,
      hourlyRate: 50,
      department: 'Autre'
    }]);
  };

  const deleteResource = (id: number) => {
    if (confirm('Supprimer cette ressource?')) {
      setResources(resources.filter(r => r.id !== id));
    }
  };

  const addProject = () => {
    const newId = Math.max(...projects.map(p => p.id), 0) + 1;
    const emptyResources: Record<string, number> = {};
    resources.forEach(r => { emptyResources[r.function] = 0; });
    setProjects([...projects, {
      id: newId,
      name: 'Nouveau projet',
      priority: projects.length + 1,
      status: 'Proposed',
      startMonth: 0,
      duration: 3,
      category: categories[0],
      rockType: 'Dept',
      description: '',
      resources: emptyResources
    }]);
  };

  const deleteProject = (id: number) => {
    if (confirm('Supprimer ce projet?')) {
      setProjects(projects.filter(p => p.id !== id));
    }
  };

  const updateResource = (id: number, field: keyof Resource, value: any) => {
    setResources(resources.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  const updateProject = (id: number, field: keyof Project, value: any) => {
    setProjects(projects.map(p => p.id === id ? { ...p, [field]: value } : p));
  };

  const updateProjectResource = (projectId: number, func: string, hours: number) => {
    setProjects(projects.map(p => 
      p.id === projectId 
        ? { ...p, resources: { ...p.resources, [func]: hours } }
        : p
    ));
  };

  // Render functions
  const renderDashboard = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-5 gap-3">
        <div className="bg-gradient-to-br from-slate-700 to-slate-900 rounded-xl p-4 text-white">
          <div className="text-slate-300 text-xs font-medium">Ressources</div>
          <div className="text-2xl font-bold mt-1">{resourceCapacity.reduce((s, r) => s + r.headcount, 0)}</div>
          <div className="text-slate-400 text-xs mt-1">personnes</div>
        </div>
        <div className="bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-xl p-4 text-white">
          <div className="text-emerald-100 text-xs font-medium">Capacité/mois</div>
          <div className="text-2xl font-bold mt-1">{gapAnalysis[0]?.totalCapacity.toLocaleString()}</div>
          <div className="text-emerald-200 text-xs mt-1">heures</div>
        </div>
        <div className="bg-gradient-to-br from-blue-500 to-blue-700 rounded-xl p-4 text-white">
          <div className="text-blue-100 text-xs font-medium">Demande/mois</div>
          <div className="text-2xl font-bold mt-1">{gapAnalysis[0]?.totalDemand.toLocaleString()}</div>
          <div className="text-blue-200 text-xs mt-1">{projects.filter(p => p.status === 'Active').length} actifs</div>
        </div>
        <div className={`bg-gradient-to-br rounded-xl p-4 text-white ${gapAnalysis[0]?.totalGap >= 0 ? 'from-teal-500 to-teal-700' : 'from-red-500 to-red-700'}`}>
          <div className="text-xs font-medium opacity-80">Écart</div>
          <div className="text-2xl font-bold mt-1">{gapAnalysis[0]?.totalGap >= 0 ? '+' : ''}{gapAnalysis[0]?.totalGap}</div>
          <div className="text-xs mt-1 opacity-80">{gapAnalysis[0]?.totalGap >= 0 ? 'Surplus' : 'Déficit'}</div>
        </div>
        <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl p-4 text-white">
          <div className="text-amber-100 text-xs font-medium">Utilisation</div>
          <div className="text-2xl font-bold mt-1">{gapAnalysis[0]?.utilizationPercent}%</div>
          <div className="text-amber-200 text-xs mt-1">{gapAnalysis[0]?.utilizationPercent > 100 ? '⚠️ Surcharge' : 'Capacité'}</div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-semibold text-slate-800">📊 Capacité vs Demande (12 mois)</h3>
          <div className="flex gap-2">
            <select value={selectedDepartment} onChange={(e) => { setSelectedDepartment(e.target.value); setSelectedFunction('ALL'); }}
              className="px-2 py-1 border border-slate-300 rounded text-sm">
              <option value="ALL">Tous départements</option>
              {departments.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <select value={selectedFunction} onChange={(e) => setSelectedFunction(e.target.value)}
              className="px-2 py-1 border border-slate-300 rounded text-sm">
              <option value="ALL">Toutes fonctions</option>
              {filteredResources.map(r => <option key={r.function} value={r.function}>{r.name}</option>)}
            </select>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart data={filteredGapData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} />
            <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
            <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }} />
            <Legend />
            <Bar dataKey="capacity" name="Capacité (h)" fill="#10b981" radius={[3, 3, 0, 0]} />
            <Bar dataKey="demand" name="Demande (h)" fill="#3b82f6" radius={[3, 3, 0, 0]} />
            <Line type="monotone" dataKey="utilization" name="Utilisation %" stroke="#f59e0b" strokeWidth={2} dot={{ fill: '#f59e0b' }} />
            <ReferenceLine y={100} stroke="#ef4444" strokeDasharray="5 5" />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <h3 className="font-semibold text-slate-800 mb-3">🎯 Écart par fonction (mois courant)</h3>
        <div className="grid grid-cols-4 gap-2">
          {resourceCapacity.map(resource => {
            const capacity = gapAnalysis[0]?.[`${resource.function}_capacity`] || 0;
            const demand = gapAnalysis[0]?.[`${resource.function}_demand`] || 0;
            const gap = capacity - demand;
            const util = capacity > 0 ? Math.round((demand / capacity) * 100) : 0;
            return (
              <div key={resource.function} className="border border-slate-200 rounded-lg p-2 text-xs">
                <div className="flex justify-between items-start">
                  <span className="font-medium text-slate-700 truncate" title={resource.name}>{resource.name}</span>
                  <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${util > 100 ? 'bg-red-100 text-red-700' : util > 85 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{util}%</span>
                </div>
                <div className="mt-1 flex justify-between text-slate-500">
                  <span>Cap: {capacity}h</span>
                  <span className={gap >= 0 ? 'text-emerald-600 font-medium' : 'text-red-600 font-medium'}>{gap >= 0 ? '+' : ''}{Math.round(gap)}h</span>
                </div>
                <div className="mt-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full transition-all ${util > 100 ? 'bg-red-500' : util > 85 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(util, 100)}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  // Function Gap Analysis - Body Count per Function
  const functionGapAnalysis = useMemo(() => {
    return resourceCapacity.map(resource => {
      // Calculate peak demand month for this function
      let peakDemand = 0;
      let peakMonth = '';
      let monthlyData: { month: string; capacity: number; demand: number; gap: number; utilization: number }[] = [];
      
      for (let m = 0; m < planningHorizon; m++) {
        const demand = demandByMonth[m][resource.function] || 0;
        const capacity = resource.hoursPerMonth;
        const gap = capacity - demand;
        const utilization = capacity > 0 ? (demand / capacity) * 100 : 0;
        
        monthlyData.push({
          month: months[m],
          capacity: Math.round(capacity),
          demand: Math.round(demand),
          gap: Math.round(gap),
          utilization: Math.round(utilization)
        });
        
        if (demand > peakDemand) {
          peakDemand = demand;
          peakMonth = months[m];
        }
      }
      
      const hoursPerPersonPerMonth = 40 * 4 * (resource.percentAvailable / 100);
      const currentBodyCount = resource.headcount;
      const peakGap = resource.hoursPerMonth - peakDemand;
      const additionalPeopleNeeded = peakGap < 0 ? Math.ceil(Math.abs(peakGap) / hoursPerPersonPerMonth) : 0;
      const peakUtilization = resource.hoursPerMonth > 0 ? (peakDemand / resource.hoursPerMonth) * 100 : 0;
      
      return {
        ...resource,
        peakDemand: Math.round(peakDemand),
        peakMonth,
        peakGap: Math.round(peakGap),
        peakUtilization: Math.round(peakUtilization),
        currentBodyCount,
        additionalPeopleNeeded,
        requiredBodyCount: currentBodyCount + additionalPeopleNeeded,
        hoursPerPersonPerMonth: Math.round(hoursPerPersonPerMonth),
        monthlyData,
        status: peakGap >= 0 ? 'OK' : 'SHORTAGE'
      };
    });
  }, [resourceCapacity, demandByMonth, planningHorizon]);

  const renderFunctions = () => (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-3">
        <div className="bg-gradient-to-br from-slate-700 to-slate-900 rounded-xl p-4 text-white">
          <div className="text-slate-300 text-xs">Total fonctions</div>
          <div className="text-2xl font-bold">{resourceCapacity.length}</div>
        </div>
        <div className="bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-xl p-4 text-white">
          <div className="text-emerald-100 text-xs">Fonctions OK</div>
          <div className="text-2xl font-bold">{functionGapAnalysis.filter(f => f.status === 'OK').length}</div>
        </div>
        <div className="bg-gradient-to-br from-red-500 to-red-700 rounded-xl p-4 text-white">
          <div className="text-red-100 text-xs">Fonctions en déficit</div>
          <div className="text-2xl font-bold">{functionGapAnalysis.filter(f => f.status === 'SHORTAGE').length}</div>
        </div>
        <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl p-4 text-white">
          <div className="text-amber-100 text-xs">Embauches requises</div>
          <div className="text-2xl font-bold">+{functionGapAnalysis.reduce((s, f) => s + f.additionalPeopleNeeded, 0)}</div>
        </div>
      </div>

      {/* Function Gap Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="bg-slate-50 border-b px-4 py-3">
          <h3 className="font-semibold text-slate-800">👥 Analyse d'effectif par FONCTION</h3>
          <p className="text-xs text-slate-500 mt-1">Écart entre la capacité actuelle et la demande des projets au pic</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-100 border-b">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Fonction</th>
                <th className="px-3 py-3 text-center text-xs font-semibold text-slate-600">Département</th>
                <th className="px-3 py-3 text-center text-xs font-semibold text-slate-600 bg-blue-50">Effectif actuel</th>
                <th className="px-3 py-3 text-center text-xs font-semibold text-slate-600">H/pers/mois</th>
                <th className="px-3 py-3 text-center text-xs font-semibold text-slate-600">Capacité totale</th>
                <th className="px-3 py-3 text-center text-xs font-semibold text-slate-600">Demande pic</th>
                <th className="px-3 py-3 text-center text-xs font-semibold text-slate-600">Mois pic</th>
                <th className="px-3 py-3 text-center text-xs font-semibold text-slate-600">Écart (h)</th>
                <th className="px-3 py-3 text-center text-xs font-semibold text-slate-600 bg-amber-50">Pers. à ajouter</th>
                <th className="px-3 py-3 text-center text-xs font-semibold text-slate-600 bg-emerald-50">Effectif requis</th>
                <th className="px-3 py-3 text-center text-xs font-semibold text-slate-600">Utilisation %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {functionGapAnalysis.sort((a, b) => b.additionalPeopleNeeded - a.additionalPeopleNeeded || b.peakUtilization - a.peakUtilization).map(func => (
                <tr key={func.function} className={func.status === 'SHORTAGE' ? 'bg-red-50' : 'hover:bg-slate-50'}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{func.name}</div>
                    <div className="text-xs text-slate-500">{func.function}</div>
                  </td>
                  <td className="px-3 py-3 text-center">
                    <span className={`px-2 py-1 rounded text-xs ${
                      func.department === 'Direction' ? 'bg-purple-100 text-purple-700' :
                      func.department === 'Ventes' ? 'bg-blue-100 text-blue-700' :
                      func.department === 'Service' ? 'bg-amber-100 text-amber-700' :
                      func.department === 'Pièces' ? 'bg-emerald-100 text-emerald-700' :
                      'bg-slate-100 text-slate-700'
                    }`}>{func.department}</span>
                  </td>
                  <td className="px-3 py-3 text-center bg-blue-50/50">
                    <span className="text-lg font-bold text-blue-700">{func.currentBodyCount}</span>
                  </td>
                  <td className="px-3 py-3 text-center text-slate-600">{func.hoursPerPersonPerMonth}h</td>
                  <td className="px-3 py-3 text-center font-medium text-emerald-600">{func.hoursPerMonth}h</td>
                  <td className="px-3 py-3 text-center font-medium text-blue-600">{func.peakDemand}h</td>
                  <td className="px-3 py-3 text-center text-slate-600">{func.peakMonth}</td>
                  <td className="px-3 py-3 text-center">
                    <span className={`font-bold ${func.peakGap >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {func.peakGap >= 0 ? '+' : ''}{func.peakGap}h
                    </span>
                  </td>
                  <td className="px-3 py-3 text-center bg-amber-50/50">
                    {func.additionalPeopleNeeded > 0 ? (
                      <span className="px-3 py-1 bg-red-500 text-white rounded-full text-sm font-bold">+{func.additionalPeopleNeeded}</span>
                    ) : (
                      <span className="text-emerald-600">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-center bg-emerald-50/50">
                    <span className="text-lg font-bold text-emerald-700">{func.requiredBodyCount}</span>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-grow h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all ${func.peakUtilization > 100 ? 'bg-red-500' : func.peakUtilization > 85 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                          style={{ width: `${Math.min(func.peakUtilization, 100)}%` }}
                        />
                      </div>
                      <span className={`text-xs font-bold w-12 text-right ${func.peakUtilization > 100 ? 'text-red-600' : func.peakUtilization > 85 ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {func.peakUtilization}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-100 border-t-2">
              <tr>
                <td colSpan={2} className="px-4 py-3 font-bold">TOTAL</td>
                <td className="px-3 py-3 text-center text-lg font-bold text-blue-700 bg-blue-50/50">
                  {functionGapAnalysis.reduce((s, f) => s + f.currentBodyCount, 0)}
                </td>
                <td></td>
                <td className="px-3 py-3 text-center font-bold text-emerald-600">
                  {functionGapAnalysis.reduce((s, f) => s + f.hoursPerMonth, 0).toLocaleString()}h
                </td>
                <td className="px-3 py-3 text-center font-bold text-blue-600">
                  {functionGapAnalysis.reduce((s, f) => s + f.peakDemand, 0).toLocaleString()}h
                </td>
                <td></td>
                <td></td>
                <td className="px-3 py-3 text-center bg-amber-50/50">
                  <span className="px-3 py-1 bg-red-500 text-white rounded-full text-sm font-bold">
                    +{functionGapAnalysis.reduce((s, f) => s + f.additionalPeopleNeeded, 0)}
                  </span>
                </td>
                <td className="px-3 py-3 text-center text-lg font-bold text-emerald-700 bg-emerald-50/50">
                  {functionGapAnalysis.reduce((s, f) => s + f.requiredBodyCount, 0)}
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Visual Summary by Department */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <h3 className="font-semibold text-slate-800 mb-3">📊 Résumé par département</h3>
        <div className="grid grid-cols-5 gap-3">
          {departments.map(dept => {
            const deptFunctions = functionGapAnalysis.filter(f => f.department === dept);
            const currentTotal = deptFunctions.reduce((s, f) => s + f.currentBodyCount, 0);
            const requiredTotal = deptFunctions.reduce((s, f) => s + f.requiredBodyCount, 0);
            const additionalNeeded = requiredTotal - currentTotal;
            
            return (
              <div key={dept} className={`p-3 rounded-lg border ${additionalNeeded > 0 ? 'border-red-300 bg-red-50' : 'border-emerald-300 bg-emerald-50'}`}>
                <div className="font-semibold text-slate-800">{dept}</div>
                <div className="mt-2 space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Actuel:</span>
                    <span className="font-bold">{currentTotal}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Requis:</span>
                    <span className="font-bold">{requiredTotal}</span>
                  </div>
                  {additionalNeeded > 0 && (
                    <div className="flex justify-between">
                      <span className="text-red-600">À embaucher:</span>
                      <span className="font-bold text-red-600">+{additionalNeeded}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderResources = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-slate-800">👥 Configuration des ressources</h3>
        <button onClick={addResource} className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-sm hover:bg-emerald-700">
          <Plus size={16} /> Ajouter
        </button>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-semibold text-slate-600">Fonction</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-slate-600">Département</th>
                <th className="px-3 py-2 text-center text-xs font-semibold text-slate-600">Effectif</th>
                <th className="px-3 py-2 text-center text-xs font-semibold text-slate-600">% Dispo</th>
                <th className="px-3 py-2 text-center text-xs font-semibold text-slate-600">H/Mois</th>
                <th className="px-3 py-2 text-center text-xs font-semibold text-slate-600">$/h</th>
                <th className="px-3 py-2 text-right text-xs font-semibold text-slate-600">Coût/Mois</th>
                <th className="px-3 py-2 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {resourceCapacity.map((resource) => (
                <tr key={resource.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2">
                    <input type="text" value={resource.name} onChange={(e) => updateResource(resource.id, 'name', e.target.value)}
                      className="w-full px-2 py-1 border border-slate-200 rounded text-sm" />
                  </td>
                  <td className="px-3 py-2">
                    <input type="text" value={resource.department} onChange={(e) => updateResource(resource.id, 'department', e.target.value)}
                      className="w-24 px-2 py-1 border border-slate-200 rounded text-sm" />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <input type="number" value={resource.headcount} onChange={(e) => updateResource(resource.id, 'headcount', parseInt(e.target.value) || 0)}
                      className="w-14 px-1 py-1 border border-slate-300 rounded text-center text-sm" />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <input type="number" value={resource.percentAvailable} onChange={(e) => updateResource(resource.id, 'percentAvailable', parseInt(e.target.value) || 0)}
                      className="w-14 px-1 py-1 border border-slate-300 rounded text-center text-sm" />%
                  </td>
                  <td className="px-3 py-2 text-center text-slate-700 font-medium">{resource.hoursPerMonth.toFixed(0)}</td>
                  <td className="px-3 py-2 text-center">
                    $<input type="number" value={resource.hourlyRate} onChange={(e) => updateResource(resource.id, 'hourlyRate', parseInt(e.target.value) || 0)}
                      className="w-14 px-1 py-1 border border-slate-300 rounded text-center text-sm" />
                  </td>
                  <td className="px-3 py-2 text-right text-emerald-600 font-medium">${resource.monthlyCost.toLocaleString()}</td>
                  <td className="px-3 py-2">
                    <button onClick={() => deleteResource(resource.id)} className="text-red-500 hover:text-red-700">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-100 border-t-2">
              <tr>
                <td colSpan={2} className="px-3 py-2 font-bold">TOTAL</td>
                <td className="px-3 py-2 text-center font-bold">{resourceCapacity.reduce((s, r) => s + r.headcount, 0)}</td>
                <td></td>
                <td className="px-3 py-2 text-center font-bold">{resourceCapacity.reduce((s, r) => s + r.hoursPerMonth, 0).toFixed(0)}</td>
                <td></td>
                <td className="px-3 py-2 text-right font-bold text-emerald-700">${resourceCapacity.reduce((s, r) => s + r.monthlyCost, 0).toLocaleString()}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );

  const renderProjects = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <h3 className="font-semibold text-slate-800">📋 Portefeuille de projets</h3>
          <span className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded text-xs font-medium">✓ {feasibleProjects.length} Réalisables</span>
          <span className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs font-medium">⚠ {atRiskProjects.length} À risque</span>
        </div>
        <button onClick={addProject} className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
          <Plus size={16} /> Ajouter projet
        </button>
      </div>
      
      {/* Projects List */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="px-2 py-2 text-center text-xs font-semibold text-slate-600 w-12">P#</th>
                <th className="px-2 py-2 text-left text-xs font-semibold text-slate-600">Projet</th>
                <th className="px-2 py-2 text-left text-xs font-semibold text-slate-600 w-20">Statut</th>
                <th className="px-2 py-2 text-center text-xs font-semibold text-slate-600 w-20">Période</th>
                <th className="px-2 py-2 text-center text-xs font-semibold text-slate-600 w-24">Total heures</th>
                <th className="px-2 py-2 text-right text-xs font-semibold text-slate-600 w-24">Coût est.</th>
                <th className="px-2 py-2 text-center text-xs font-semibold text-slate-600 w-16">Faisable?</th>
                <th className="px-2 py-2 text-center text-xs font-semibold text-slate-600 w-24">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {projectFeasibility.sort((a, b) => a.priority - b.priority).map(project => (
                <tr key={project.id} className={!project.feasible ? 'bg-red-50/50' : 'hover:bg-slate-50'}>
                  <td className="px-2 py-2 text-center">
                    <input type="number" value={project.priority} onChange={(e) => updateProject(project.id, 'priority', parseInt(e.target.value) || 1)}
                      className="w-10 px-1 py-0.5 border border-slate-300 rounded text-center text-sm" />
                  </td>
                  <td className="px-2 py-2">
                    <input type="text" value={project.name} onChange={(e) => updateProject(project.id, 'name', e.target.value)}
                      className="w-full px-2 py-0.5 border border-slate-200 rounded text-sm" />
                  </td>
                  <td className="px-2 py-2">
                    <select value={project.status} onChange={(e) => updateProject(project.id, 'status', e.target.value)}
                      className="w-full px-1 py-0.5 border border-slate-300 rounded text-xs">
                      <option value="Active">Actif</option>
                      <option value="Planned">Planifié</option>
                      <option value="Proposed">Proposé</option>
                    </select>
                  </td>
                  <td className="px-2 py-2 text-center text-xs text-slate-600">
                    {months[project.startMonth]} → {months[(project.startMonth + project.duration - 1) % 12]}
                    <div className="text-slate-400">({project.duration} mois)</div>
                  </td>
                  <td className="px-2 py-2 text-center font-medium">
                    {Object.values(project.resources).reduce((a, b) => a + b, 0).toLocaleString()}h
                  </td>
                  <td className="px-2 py-2 text-right font-medium text-slate-700">${project.estimatedCost.toLocaleString()}</td>
                  <td className="px-2 py-2 text-center">
                    {project.feasible ? (
                      <span className="text-emerald-600 font-bold text-lg">✓</span>
                    ) : (
                      <div className="group relative inline-block">
                        <span className="text-red-600 font-bold text-lg cursor-help">⚠</span>
                        <div className="absolute z-20 hidden group-hover:block bg-slate-900 text-white text-xs rounded p-2 w-64 right-0 mt-1 shadow-xl">
                          <div className="font-semibold mb-1 text-red-300">Contraintes:</div>
                          {project.issues.map((i, idx) => <div key={idx} className="py-0.5">{i.resourceName}: -{i.shortage}h ({i.month})</div>)}
                        </div>
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-2 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <button onClick={() => setEditingProject(editingProject === project.id ? null : project.id)} 
                        className={`px-2 py-1 rounded text-xs ${editingProject === project.id ? 'bg-blue-600 text-white' : 'bg-blue-100 text-blue-700 hover:bg-blue-200'}`}>
                        {editingProject === project.id ? 'Fermer' : 'Éditer heures'}
                      </button>
                      <button onClick={() => deleteProject(project.id)} className="text-red-500 hover:text-red-700 p-1">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Resource Allocation Panel (when editing a project) */}
      {editingProject && (
        <div className="bg-white rounded-xl border-2 border-blue-300 shadow-lg overflow-hidden">
          <div className="bg-blue-50 border-b border-blue-200 px-4 py-3">
            <div className="flex justify-between items-center">
              <div>
                <h4 className="font-semibold text-blue-800">
                  📝 Allocation des ressources: {projects.find(p => p.id === editingProject)?.name}
                </h4>
                <p className="text-xs text-blue-600 mt-0.5">Assigner les heures totales par fonction pour ce projet</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-sm">
                  <span className="text-slate-500">Début:</span>
                  <select value={projects.find(p => p.id === editingProject)?.startMonth || 0} 
                    onChange={(e) => updateProject(editingProject, 'startMonth', parseInt(e.target.value))}
                    className="ml-1 px-2 py-1 border border-slate-300 rounded text-sm">
                    {months.map((m, i) => <option key={i} value={i}>{m}</option>)}
                  </select>
                </div>
                <div className="text-sm">
                  <span className="text-slate-500">Durée:</span>
                  <input type="number" value={projects.find(p => p.id === editingProject)?.duration || 1}
                    onChange={(e) => updateProject(editingProject, 'duration', parseInt(e.target.value) || 1)}
                    className="ml-1 w-14 px-2 py-1 border border-slate-300 rounded text-center text-sm" /> mois
                </div>
                <button onClick={() => setEditingProject(null)} className="text-slate-500 hover:text-slate-700">✕</button>
              </div>
            </div>
          </div>
          
          <div className="p-4">
            <div className="grid grid-cols-1 gap-4">
              {departments.map(dept => {
                const deptResources = resourceCapacity.filter(r => r.department === dept);
                if (deptResources.length === 0) return null;
                
                return (
                  <div key={dept} className="border border-slate-200 rounded-lg overflow-hidden">
                    <div className={`px-3 py-2 text-sm font-semibold ${
                      dept === 'Direction' ? 'bg-purple-50 text-purple-700' :
                      dept === 'Ventes' ? 'bg-blue-50 text-blue-700' :
                      dept === 'Service' ? 'bg-amber-50 text-amber-700' :
                      dept === 'Pièces' ? 'bg-emerald-50 text-emerald-700' :
                      'bg-slate-50 text-slate-700'
                    }`}>
                      {dept}
                    </div>
                    <div className="p-3">
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                        {deptResources.map(resource => {
                          const currentProject = projects.find(p => p.id === editingProject);
                          const allocatedHours = currentProject?.resources[resource.function] || 0;
                          const monthlyDemand = allocatedHours / (currentProject?.duration || 1);
                          const utilization = resource.hoursPerMonth > 0 ? (monthlyDemand / resource.hoursPerMonth) * 100 : 0;
                          const isOverloaded = utilization > 50; // Single project taking >50% is a warning
                          
                          return (
                            <div key={resource.function} className={`p-3 rounded-lg border ${isOverloaded ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-slate-50'}`}>
                              <div className="flex justify-between items-start mb-2">
                                <div>
                                  <div className="font-medium text-slate-800 text-sm">{resource.name}</div>
                                  <div className="text-xs text-slate-500">{resource.function} • {resource.headcount} pers.</div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 mb-2">
                                <input 
                                  type="number" 
                                  value={allocatedHours}
                                  onChange={(e) => updateProjectResource(editingProject, resource.function, parseInt(e.target.value) || 0)}
                                  className="w-20 px-2 py-1.5 border border-slate-300 rounded text-center text-sm font-medium"
                                  placeholder="0"
                                />
                                <span className="text-sm text-slate-600">heures total</span>
                              </div>
                              <div className="text-xs text-slate-500 space-y-0.5">
                                <div className="flex justify-between">
                                  <span>Capacité dispo:</span>
                                  <span className="font-medium text-emerald-600">{resource.hoursPerMonth}h/mois</span>
                                </div>
                                <div className="flex justify-between">
                                  <span>Ce projet:</span>
                                  <span className={`font-medium ${isOverloaded ? 'text-amber-600' : 'text-slate-600'}`}>
                                    {monthlyDemand.toFixed(0)}h/mois ({utilization.toFixed(0)}%)
                                  </span>
                                </div>
                              </div>
                              {/* Mini utilization bar */}
                              <div className="mt-2 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                <div 
                                  className={`h-full transition-all ${utilization > 80 ? 'bg-red-500' : utilization > 50 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                  style={{ width: `${Math.min(utilization, 100)}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Summary */}
            <div className="mt-4 p-3 bg-slate-100 rounded-lg flex justify-between items-center">
              <div className="text-sm text-slate-600">
                <strong>Total projet:</strong> {Object.values(projects.find(p => p.id === editingProject)?.resources || {}).reduce((a, b) => a + b, 0).toLocaleString()} heures
              </div>
              <div className="text-sm text-slate-600">
                <strong>Coût estimé:</strong> ${projectFeasibility.find(p => p.id === editingProject)?.estimatedCost.toLocaleString() || 0}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderRoadmap = () => (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
      <h3 className="font-semibold text-slate-800 mb-3">🗓️ Roadmap (Gantt)</h3>
      <div className="overflow-x-auto">
        <div className="min-w-[800px]">
          <div className="flex border-b border-slate-200 pb-2 mb-2">
            <div className="w-48 flex-shrink-0 text-xs font-medium text-slate-600">Projet</div>
            {months.map(m => <div key={m} className="flex-1 text-center text-xs text-slate-500">{m}</div>)}
          </div>
          {projectFeasibility.sort((a, b) => a.priority - b.priority).map(project => (
            <div key={project.id} className="flex items-center py-1.5 border-b border-slate-100">
              <div className="w-48 flex-shrink-0 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-slate-700 flex items-center justify-center text-white text-xs font-bold">{project.priority}</span>
                <span className="text-xs truncate">{project.name}</span>
              </div>
              <div className="flex flex-1 relative h-6">
                {months.map((_, i) => <div key={i} className="flex-1 border-l border-slate-100" />)}
                <div className={`absolute top-0.5 h-5 rounded flex items-center px-1 text-xs text-white ${project.feasible ? (project.status === 'Active' ? 'bg-emerald-500' : project.status === 'Planned' ? 'bg-blue-500' : 'bg-slate-400') : 'bg-red-500 bg-stripes'}`}
                  style={{ left: `${(project.startMonth / 12) * 100}%`, width: `${(project.duration / 12) * 100}%`, minWidth: '40px' }}>
                  {project.duration}mo {!project.feasible && '⚠'}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex gap-4 mt-3 text-xs">
        <div className="flex items-center gap-1"><div className="w-3 h-2 bg-emerald-500 rounded" /> Actif</div>
        <div className="flex items-center gap-1"><div className="w-3 h-2 bg-blue-500 rounded" /> Planifié</div>
        <div className="flex items-center gap-1"><div className="w-3 h-2 bg-slate-400 rounded" /> Proposé</div>
        <div className="flex items-center gap-1"><div className="w-3 h-2 bg-red-500 rounded" /> À risque</div>
      </div>
    </div>
  );

  const renderRecommendations = () => (
    <div className="space-y-4">
      <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-xl p-5 text-white">
        <h3 className="font-bold text-lg mb-4">📊 Sommaire exécutif - {clientName}</h3>
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-white/10 rounded-lg p-3">
            <div className="text-slate-400 text-xs">Projets réalisables</div>
            <div className="text-2xl font-bold text-emerald-400">{feasibleProjects.length}/{projects.length}</div>
          </div>
          <div className="bg-white/10 rounded-lg p-3">
            <div className="text-slate-400 text-xs">Projets à risque</div>
            <div className="text-2xl font-bold text-red-400">{atRiskProjects.length}</div>
          </div>
          <div className="bg-white/10 rounded-lg p-3">
            <div className="text-slate-400 text-xs">Embauches requises</div>
            <div className="text-2xl font-bold text-amber-400">+{hiringRecommendations.reduce((s, r) => s + r.additionalNeeded, 0)}</div>
          </div>
          <div className="bg-white/10 rounded-lg p-3">
            <div className="text-slate-400 text-xs">Invest. additionnel</div>
            <div className="text-2xl font-bold text-blue-400">${(hiringRecommendations.reduce((s, r) => s + r.monthlyCostIncrease, 0) / 1000).toFixed(0)}K/mo</div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border-2 border-emerald-200 p-4">
        <h3 className="font-bold text-emerald-800 mb-3">✅ OPTION A: Sans embauche ({feasibleProjects.length} projets)</h3>
        {feasibleProjects.length === 0 ? (
          <p className="text-slate-500 text-sm">Aucun projet réalisable avec la capacité actuelle.</p>
        ) : (
          <div className="space-y-2">
            {feasibleProjects.map(p => (
              <div key={p.id} className="flex justify-between items-center p-2 bg-emerald-50 rounded border border-emerald-100">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xs font-bold">{p.priority}</span>
                  <span className="font-medium text-slate-800">{p.name}</span>
                </div>
                <span className="text-slate-600">${p.estimatedCost.toLocaleString()}</span>
              </div>
            ))}
            <div className="mt-3 p-2 bg-emerald-100 rounded font-semibold text-emerald-800 flex justify-between">
              <span>Total Option A:</span>
              <span>${feasibleProjects.reduce((s, p) => s + p.estimatedCost, 0).toLocaleString()}</span>
            </div>
          </div>
        )}
      </div>

      {hiringRecommendations.length > 0 && (
        <div className="bg-white rounded-xl border-2 border-amber-200 p-4">
          <h3 className="font-bold text-amber-800 mb-3">👥 OPTION B: Embauches pour tous les projets</h3>
          <table className="w-full text-sm">
            <thead className="border-b">
              <tr>
                <th className="text-left py-1 text-xs text-slate-600">Fonction</th>
                <th className="text-center py-1 text-xs text-slate-600">Actuel</th>
                <th className="text-center py-1 text-xs text-slate-600">+Requis</th>
                <th className="text-center py-1 text-xs text-slate-600">Déficit</th>
                <th className="text-right py-1 text-xs text-slate-600">Coût/mo</th>
              </tr>
            </thead>
            <tbody>
              {hiringRecommendations.map(r => (
                <tr key={r.function} className="border-b border-slate-100">
                  <td className="py-1.5 font-medium">{r.name}</td>
                  <td className="py-1.5 text-center">{r.currentHeadcount}</td>
                  <td className="py-1.5 text-center"><span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded font-bold">+{r.additionalNeeded}</span></td>
                  <td className="py-1.5 text-center text-red-600">{r.peakShortageHours}h</td>
                  <td className="py-1.5 text-right text-amber-600">+${r.monthlyCostIncrease.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-amber-50">
              <tr>
                <td className="py-2 font-bold">TOTAL</td>
                <td></td>
                <td className="py-2 text-center font-bold">+{hiringRecommendations.reduce((s, r) => s + r.additionalNeeded, 0)}</td>
                <td></td>
                <td className="py-2 text-right font-bold text-amber-700">+${hiringRecommendations.reduce((s, r) => s + r.monthlyCostIncrease, 0).toLocaleString()}/mo</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );

  // Main render
  return (
    <div className="min-h-screen bg-slate-100">
      {/* Header */}
      <header className="bg-gradient-to-r from-slate-800 to-slate-900 text-white sticky top-0 z-50 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <span className="text-2xl">🚚</span>
              <div>
                <div className="flex items-center gap-2">
                  <input type="text" value={clientName} onChange={(e) => setClientName(e.target.value)}
                    className="bg-transparent border-b border-slate-600 text-xl font-bold focus:outline-none focus:border-white" />
                </div>
                <p className="text-xs text-slate-400">Planification de capacité PMO</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm cursor-pointer">
                <Upload size={16} /> Charger
                <input type="file" accept=".json" onChange={importScenario} className="hidden" />
              </label>
              <button onClick={() => setShowSaveModal(true)} className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 rounded-lg text-sm">
                <Download size={16} /> Sauvegarder
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white border-b border-slate-200 sticky top-14 z-40">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex gap-1 overflow-x-auto">
            {[
              { id: 'dashboard', label: '📊 Dashboard' },
              { id: 'functions', label: '👥 Fonctions' },
              { id: 'resources', label: '⚙️ Ressources' },
              { id: 'projects', label: '📋 Projets' },
              { id: 'roadmap', label: '🗓️ Roadmap' },
              { id: 'recommendations', label: '💡 Recommandations' },
            ].map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${activeTab === tab.id ? 'text-blue-600 border-blue-600' : 'text-slate-600 border-transparent hover:bg-slate-50'}`}>
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-4">
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'functions' && renderFunctions()}
        {activeTab === 'resources' && renderResources()}
        {activeTab === 'projects' && renderProjects()}
        {activeTab === 'roadmap' && renderRoadmap()}
        {activeTab === 'recommendations' && renderRecommendations()}
      </main>

      {/* Save Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-96 shadow-xl">
            <h3 className="font-bold text-lg mb-4">💾 Sauvegarder le scénario</h3>
            <input type="text" placeholder="Nom du scénario (optionnel)"
              value={scenarioName} onChange={(e) => setScenarioName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg mb-4" />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setShowSaveModal(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Annuler</button>
              <button onClick={exportScenario} className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">Télécharger JSON</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
