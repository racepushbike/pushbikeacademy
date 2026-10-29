export type CommunityStatus = "trial" | "active" | "expired" | "suspended";

export function getTrialState(status: CommunityStatus, trialEndsAt: string) {
  const trialEndTime = Date.parse(trialEndsAt);
  const trialEnded = status === "trial" && trialEndTime <= Date.now();
  const remainingDays = Math.max(0, Math.ceil((trialEndTime - Date.now()) / 86_400_000));

  const label = status === "trial"
    ? trialEnded ? "Trial berakhir" : `Trial · ${remainingDays} hari tersisa`
    : {
      active: "Aktif",
      expired: "Baca saja",
      suspended: "Ditangguhkan",
    }[status];

  return {
    label,
    remainingDays,
    trialEnded,
    isReadOnly: status === "expired" || status === "suspended" || trialEnded,
  };
}
