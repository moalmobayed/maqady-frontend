import type { AdminMovieCreditRole } from "./types";

export type AdminMoviePersonSuggestion = {
  name: string;
  roles: AdminMovieCreditRole[];
};

export const adminMoviePeopleSuggestions: AdminMoviePersonSuggestion[] = [
  { name: "Maged El Kedwany", roles: ["Actor"] },
  { name: "Nelly Karim", roles: ["Actor"] },
  { name: "Donia Samir Ghanem", roles: ["Actor"] },
  { name: "Amr Youssef", roles: ["Actor"] },
  { name: "Mohamed Henedy", roles: ["Actor"] },
  { name: "Yasmin Raeis", roles: ["Actor"] },
  { name: "Marwan Hamed", roles: ["Director"] },
  { name: "Ahmed Mourad", roles: ["Writer"] },
  { name: "Hesham Nazih", roles: ["Composer"] },
];
