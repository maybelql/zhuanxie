import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("请输入有效的邮箱地址"),
  password: z.string().min(4, "密码至少4个字符"),
});

export const registerSchema = z.object({
  email: z.string().email("请输入有效的邮箱地址"),
  name: z.string().min(2, "姓名至少2个字符").max(50, "姓名最多50个字符"),
  password: z.string().min(6, "密码至少6个字符"),
  confirmPassword: z.string().min(6, "请确认密码"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "两次输入的密码不一致",
  path: ["confirmPassword"],
});

export const projectSchema = z.object({
  title: z.string().min(1, "项目标题不能为空").max(200, "项目标题最多200个字符"),
});

export const assetUploadSchema = z.object({
  type: z.enum(["IMAGE", "CODE", "PDF", "ARCHITECTURE_JSON"]),
  file: z.instanceof(File),
});

export const reviewRequestSchema = z.object({
  draftId: z.string().uuid("无效的草稿ID"),
  mode: z.enum(["realtime", "batch", "incremental"]),
  dimensions: z.array(z.enum(["A", "B", "C", "D", "E"])).optional(),
});

export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
export type ProjectFormData = z.infer<typeof projectSchema>;
export type AssetUploadFormData = z.infer<typeof assetUploadSchema>;
export type ReviewRequestFormData = z.infer<typeof reviewRequestSchema>;
