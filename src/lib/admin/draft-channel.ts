/** Tells a preview open in its own tab or window that a draft has changed. */
export const draftChannel = (project: string) => new BroadcastChannel(`cms-drafts:${project}`);
