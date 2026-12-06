export const activities = [
  { id: "study", label: "Study" },
  { id: "work", label: "Work" },
] as const;

export type Activity = (typeof activities)[number]["id"];

export const categories = {
  study: [
    { id: "mathematics", label: "Mathematics" },
    { id: "science", label: "Science" },
    { id: "english", label: "English" },
    { id: "ielts", label: "IELTS" },
    { id: "literature", label: "Literature" },
    { id: "study-other", label: "Other" },
  ],
  work: [
    { id: "coding", label: "Coding" },
    { id: "planning", label: "Planning" },
    { id: "work-other", label: "Other" },
  ],
} as const;

export function categoryLabel(activity: Activity, category: string) {
  return categories[activity].find(({ id }) => id === category)?.label;
}
