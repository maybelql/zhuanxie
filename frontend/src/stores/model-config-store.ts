import { create } from "zustand";

type ModelProvider = "doubao" | "kimi" | "deepseek";

interface ModelConfig {
  visionModel: ModelProvider;
  codeModel: ModelProvider;
  complianceModel: ModelProvider;
  generationModel: ModelProvider;
}

interface ModelConfigState {
  config: ModelConfig;
  setConfig: (config: Partial<ModelConfig>) => void;
}

const defaultConfig: ModelConfig = {
  visionModel: "doubao",
  codeModel: "deepseek",
  complianceModel: "deepseek",
  generationModel: "deepseek",
};

export const useModelConfigStore = create<ModelConfigState>((set) => ({
  config: defaultConfig,
  setConfig: (partial) =>
    set((state) => ({
      config: { ...state.config, ...partial },
    })),
}));
