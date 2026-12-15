import { create } from 'zustand'

interface SceneState {
  navScrolled: boolean
  setNavScrolled: (scrolled: boolean) => void
}

export const useSceneStore = create<SceneState>((set) => ({
  navScrolled: false,
  setNavScrolled: (scrolled) =>
    set((state) => (state.navScrolled === scrolled ? state : { navScrolled: scrolled })),
}))
