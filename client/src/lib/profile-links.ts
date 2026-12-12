type PlayerProfileLink = {
  userId: string;
  profileSlug?: string | null;
};

export function playerProfileHref(player: PlayerProfileLink) {
  const slug = encodeURIComponent(player.profileSlug || player.userId);
  return `/player/${slug}/card`;
}