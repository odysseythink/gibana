export interface ILMPhaseAction {
  [key: string]: Record<string, unknown>;
}

export interface ILMPhase {
  min_age?: string;
  actions?: ILMPhaseAction;
}

export interface ILMPolicyConfig {
  phases: {
    hot?: ILMPhase;
    warm?: ILMPhase;
    cold?: ILMPhase;
    frozen?: ILMPhase;
    delete?: ILMPhase;
  };
}

export interface ILMPolicy {
  name: string;
  version?: number;
  policy?: ILMPolicyConfig;
}
