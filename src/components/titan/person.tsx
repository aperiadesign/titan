import { Avatar, AvatarFallback } from "aperia-ds5"
import { initials } from "aperia-ds5/format"
import { avatarColors } from "@/lib/avatar-colors"

/**
 * A person as a grid value, such as Last Updated By: their small avatar, in their colour on every screen, and their
 * name. No one shows a muted "—" with no avatar.
 */
export function PersonName({ name }: { name?: string }) {
  if (!name) return <span className="text-muted-foreground">—</span>
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <Avatar size="sm" colors={avatarColors(name)}>
        <AvatarFallback>{initials(name)}</AvatarFallback>
      </Avatar>
      <span className="truncate">{name}</span>
    </span>
  )
}
