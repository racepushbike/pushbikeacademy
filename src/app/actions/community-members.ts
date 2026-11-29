"use server";

import { requireCommunityAdmin } from "@/lib/communities/admin";
import { getMemberActivationRedirect, sendMemberActivationLink } from "@/lib/communities/member-activation";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type AddMemberResult =
  | { ok: true; status: "linked" | "invited" | "resent" }
  | { ok: false; message: string };

export async function addCoachToCommunity(formData: FormData): Promise<AddMemberResult> {
  return addMember(formData, "coach");
}

export async function inviteParentToStudent(formData: FormData): Promise<AddMemberResult> {
  return addMember(formData, "parent");
}

async function addMember(formData: FormData, role: "coach" | "parent"): Promise<AddMemberResult> {
  const communityId = String(formData.get("communityId") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const fullName = String(formData.get("fullName") ?? "").trim();
  const studentId = role === "parent" ? String(formData.get("studentId") ?? "").trim() : "";

  if (!isUuid(communityId) || !isEmail(email) || fullName.length < 2 || fullName.length > 120) {
    return { ok: false, message: "Isi nama lengkap dan email yang valid." };
  }
  if (role === "parent" && !isUuid(studentId)) {
    return { ok: false, message: "Data Rider tidak ditemukan. Muat ulang halaman lalu coba lagi." };
  }

  const { supabase, canWrite } = await requireCommunityAdmin(communityId);
  if (!canWrite) return { ok: false, message: "Komunitas sedang dalam mode baca saja." };

  if (studentId) {
    const { data: student } = await supabase
      .from("students")
      .select("id")
      .eq("community_id", communityId)
      .eq("id", studentId)
      .maybeSingle();
    if (!student) return { ok: false, message: "Rider tidak ditemukan di komunitas ini." };
  }

  const { data: existingUserId, error: linkError } = await supabase.rpc("link_community_member", {
    p_community_id: communityId,
    p_email: email,
    p_role: role,
  });

  if (!linkError) {
    if (studentId) {
      const { error } = await supabase
        .from("students")
        .update({ parent_user_id: existingUserId })
        .eq("community_id", communityId)
        .eq("id", studentId);
      if (error) return { ok: false, message: "Akun wali ditautkan, tetapi belum berhasil dipasangkan ke Rider." };
    }

    const adminClient = createSupabaseAdminClient();
    if (adminClient && existingUserId) {
      const { data: userData } = await adminClient.auth.admin.getUserById(existingUserId);
      if (userData.user && !userData.user.email_confirmed_at) {
        const sent = await sendMemberActivationLink(email, communityId, role);
        if (!sent) return { ok: false, message: "Tautan baru belum terkirim. Tunggu sebentar, lalu coba lagi." };
        return { ok: true, status: "resent" };
      }
    }

    return { ok: true, status: "linked" };
  }

  if (linkError.code !== "P0002") {
    if (linkError.code === "23514" && linkError.message.includes("batas pelatih")) {
      return { ok: false, message: "Paket komunitas sudah mencapai batas pelatih. Ajukan perubahan paket di menu Paket." };
    }
    return { ok: false, message: `Akun ${role === "coach" ? "pelatih" : "wali"} belum berhasil ditambahkan. Coba lagi.` };
  }

  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return {
      ok: false,
      message: "Undangan belum aktif. Tambahkan SUPABASE_SERVICE_ROLE_KEY di environment server.",
    };
  }

  const redirectTo = await getMemberActivationRedirect(communityId, role);
  if (!redirectTo) return { ok: false, message: "Alamat aplikasi tidak terbaca. Coba muat ulang halaman." };
  const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName },
    redirectTo,
  });

  if (inviteError) {
    return { ok: false, message: "Undangan belum terkirim. Periksa email atau pengaturan email Supabase." };
  }

  const { error: membershipError } = await supabase.rpc("link_community_member", {
    p_community_id: communityId,
    p_email: email,
    p_role: role,
  });

  if (membershipError) {
    if (inviteData.user) await adminClient.auth.admin.deleteUser(inviteData.user.id);
    return { ok: false, message: "Undangan dibuat, tetapi akun belum berhasil dimasukkan ke komunitas." };
  }

  if (studentId) {
    const linkedUserId = inviteData.user?.id;
    const { error } = await supabase
      .from("students")
      .update({ parent_user_id: linkedUserId })
      .eq("community_id", communityId)
      .eq("id", studentId);
    if (error) {
      if (linkedUserId) await adminClient.auth.admin.deleteUser(linkedUserId);
      return { ok: false, message: "Undangan dibuat, tetapi akun belum berhasil dipasangkan ke Rider." };
    }
  }

  return { ok: true, status: "invited" };
}

function isEmail(value: string) {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
