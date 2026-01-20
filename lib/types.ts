export interface Resource {
  id: number;
  name: string;
  function: string;
  headcount: number;
  percentAvailable: number;
  hourlyRate: number;
  department: string;
}

export interface Project {
  id: number;
  name: string;
  priority: number;
  status: 'Active' | 'Planned' | 'Proposed';
  startMonth: number;
  duration: number;
  category: string;
  rockType: 'Company' | 'Dept';
  description?: string;
  resources: Record<string, number>;
}

export interface Scenario {
  id: string;
  name: string;
  clientName: string;
  createdAt: string;
  updatedAt: string;
  resources: Resource[];
  projects: Project[];
}

export interface ResourceCapacity extends Resource {
  hoursPerWeek: number;
  hoursPerMonth: number;
  monthlyCost: number;
}

export interface ProjectFeasibility extends Project {
  feasible: boolean;
  issues: ResourceIssue[];
  estimatedCost: number;
}

export interface ResourceIssue {
  func: string;
  resourceName: string;
  month: string;
  shortage: number;
  demand: number;
  capacity: number;
}

export interface HiringRecommendation {
  function: string;
  name: string;
  department: string;
  currentHeadcount: number;
  additionalNeeded: number;
  peakShortageHours: number;
  worstMonth: string;
  monthlyCostIncrease: number;
}
