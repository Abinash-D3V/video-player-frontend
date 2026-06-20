import { create } from 'zustand';

interface Video {
  id: string;
  title: string;
  videoUrl: string;
}

interface Store {
  currentVideo: Video | null;
  setCurrentVideo: (video: Video) => void;
}

export const useVideoStore = create<Store>((set) => ({
  currentVideo: null,

  setCurrentVideo: (video) =>
    set({
      currentVideo: video,
    }),
}));