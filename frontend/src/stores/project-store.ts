import { create } from "zustand";
import type { Project, Draft, TopologyData, Annotation } from "@/types";

interface ProjectState {
  currentProject: Project | null;
  currentDraft: Draft | null;
  topologyData: TopologyData | null;
  annotations: Annotation[];
  isGenerating: boolean;
  isReviewing: boolean;
  setProject: (project: Project | null) => void;
  setDraft: (draft: Draft | null) => void;
  setTopologyData: (data: TopologyData | null) => void;
  setAnnotations: (annotations: Annotation[]) => void;
  setGenerating: (generating: boolean) => void;
  setReviewing: (reviewing: boolean) => void;
  updateDraftContent: (content: string) => void;
}

export const useProjectStore = create<ProjectState>((set) => ({
  currentProject: null,
  currentDraft: null,
  topologyData: null,
  annotations: [],
  isGenerating: false,
  isReviewing: false,
  setProject: (currentProject) => set({ currentProject }),
  setDraft: (currentDraft) => set({ currentDraft }),
  setTopologyData: (topologyData) => set({ topologyData }),
  setAnnotations: (annotations) => set({ annotations }),
  setGenerating: (isGenerating) => set({ isGenerating }),
  setReviewing: (isReviewing) => set({ isReviewing }),
  updateDraftContent: (content) =>
    set((state) => ({
      currentDraft: state.currentDraft
        ? { ...state.currentDraft, content }
        : null,
    })),
}));
