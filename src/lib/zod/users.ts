import { z } from "zod";

export const inviteUserSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format alamat email tidak valid.")
    .transform((v) => v.toLowerCase()),
  role: z.enum(["school_admin", "school_staff"], {
    message: "Peran harus Admin Sekolah atau Staf Sekolah.",
  }),
});

export const toggleMemberStatusSchema = z.object({
  memberId: z.string().uuid("ID anggota tidak valid."),
  status: z.enum(["active", "disabled"]),
});

export const cancelInvitationSchema = z.object({
  invitationId: z.string().uuid("ID undangan tidak valid."),
});

export type InviteUserInput = z.infer<typeof inviteUserSchema>;
export type ToggleMemberStatusInput = z.infer<typeof toggleMemberStatusSchema>;
