import type {
  AdminMovieCredit,
  AdminMovieCreditRole,
  AdminMovieEditorState,
  AdminMoviePhoto,
  AdminMovieVideo,
} from "./types";

export function replaceAdminMoviePhotos(
  movie: AdminMovieEditorState,
  photos: AdminMoviePhoto[],
): AdminMovieEditorState {
  return {
    ...movie,
    photos: photos.map((photo, position) => ({ ...photo, position })),
    photoCount: Math.max(
      0,
      movie.photoCount + photos.length - movie.photos.length,
    ),
  };
}

export function replaceAdminMovieVideos(
  movie: AdminMovieEditorState,
  nextVideos: AdminMovieVideo[],
): AdminMovieEditorState {
  const videos =
    nextVideos.some((video) => video.id.startsWith("local-video-")) &&
    nextVideos.length > 0 &&
    !nextVideos.some((video) => video.isHero)
      ? nextVideos.map((video, index) => ({
          ...video,
          isHero: index === 0,
        }))
      : nextVideos;
  const positionedVideos = videos.map((video, position) => ({
    ...video,
    position,
  }));

  return {
    ...movie,
    videos: positionedVideos,
    videoCount: Math.max(
      0,
      movie.videoCount + positionedVideos.length - movie.videos.length,
    ),
    publishing: {
      ...movie.publishing,
      heroVideoId:
        positionedVideos.find((video) => video.isHero)?.id ?? "",
    },
  };
}

export function replaceAdminMovieCredits(
  movie: AdminMovieEditorState,
  credits: AdminMovieCredit[],
): AdminMovieEditorState {
  return {
    ...movie,
    credits,
    creditCount: Math.max(
      0,
      movie.creditCount + credits.length - movie.credits.length,
    ),
  };
}

export function isSupportedAdminMoviePhoto(file: File) {
  return file.type === "image/png" || file.type === "image/jpeg";
}

export function isValidAdminMovieVideoUrl(value: string) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      (url.hostname === "youtu.be" ||
        url.hostname === "youtube.com" ||
        url.hostname === "www.youtube.com")
    );
  } catch {
    return false;
  }
}

export function createLocalAdminMovieCredit(
  person: string,
  roles: AdminMovieCreditRole[],
): AdminMovieCredit {
  return {
    id: `local-credit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    person,
    characterName: "",
    roles: roles.length > 0 ? roles : ["Actor"],
  };
}
