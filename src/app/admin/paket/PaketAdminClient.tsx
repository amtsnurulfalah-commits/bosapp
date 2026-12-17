"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { IconAlertTriangle, IconChevronDown } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/toast-host";
import type { AdminPlanRecord } from "@/lib/db/repositories/platform";
import { formatRupiah } from "@/lib/format/idr";
import {
  deleteOrArchivePlanAction,
  restorePlanAction,
  upsertPlanAction,
} from "./actions";

interface MobileMenuState {
  plan: AdminPlanRecord;
  top: number;
  right: number;
}

export function PaketAdminClient({ plans }: { plans: AdminPlanRecord[] }) {
  const { showToast } = useToast();

  const activePlans = useMemo(
    () => plans.filter((p) => p.archivedAt === null),
    [plans]
  );
  const archivedPlans = useMemo(
    () => plans.filter((p) => p.archivedAt !== null),
    [plans]
  );

  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const editingPlan = useMemo(
    () => activePlans.find((p) => p.id === editingPlanId) ?? null,
    [activePlans, editingPlanId]
  );

  const [name, setName] = useState("");
  const [priceIdr, setPriceIdr] = useState(150_000);
  const [durationUnit, setDurationUnit] = useState<"day" | "month">("month");
  const [durationValue, setDurationValue] = useState(1);
  const [accountLimit, setAccountLimit] = useState(3);
  const [featurePackagePrint, setFeaturePackagePrint] = useState(true);
  const [featureEmailSend, setFeatureEmailSend] = useState(true);
  const [emailQuotaSingle, setEmailQuotaSingle] = useState<string>("20");
  const [emailQuotaPackage, setEmailQuotaPackage] = useState<string>("5");
  const [renewalDiscountPercent, setRenewalDiscountPercent] = useState(10);
  const [displayOrder, setDisplayOrder] = useState(activePlans.length + 1);
  const [visibleOnLanding, setVisibleOnLanding] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showArchived, setShowArchived] = useState(false);
  const [confirmPlan, setConfirmPlan] = useState<AdminPlanRecord | null>(null);
  const [mutatingPlanId, setMutatingPlanId] = useState<string | null>(null);
  const [restoringPlanId, setRestoringPlanId] = useState<string | null>(null);

  const [mobileMenu, setMobileMenu] = useState<MobileMenuState | null>(null);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);
  const formCardRef = useRef<HTMLDivElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const resetFormToCreate = (nextOrder = activePlans.length + 1) => {
    setEditingPlanId(null);
    setName("");
    setPriceIdr(150_000);
    setDurationUnit("month");
    setDurationValue(1);
    setAccountLimit(3);
    setFeaturePackagePrint(true);
    setFeatureEmailSend(true);
    setEmailQuotaSingle("20");
    setEmailQuotaPackage("5");
    setRenewalDiscountPercent(10);
    setDisplayOrder(nextOrder);
    setVisibleOnLanding(true);
  };

  const startEdit = (plan: AdminPlanRecord) => {
    if (plan.isTrial || plan.archivedAt !== null) return;
    setMobileMenu(null);
    setEditingPlanId(plan.id);
    setName(plan.name);
    setPriceIdr(plan.priceIdr);
    setDurationUnit(plan.durationUnit);
    setDurationValue(plan.durationValue);
    setAccountLimit(plan.accountLimit);
    setFeaturePackagePrint(plan.featurePackagePrint);
    setFeatureEmailSend(plan.featureEmailSend);
    setEmailQuotaSingle(
      plan.emailQuotaSingle === null ? "" : String(plan.emailQuotaSingle)
    );
    setEmailQuotaPackage(
      plan.emailQuotaPackage === null ? "" : String(plan.emailQuotaPackage)
    );
    setRenewalDiscountPercent(plan.renewalDiscountPercent);
    setDisplayOrder(plan.displayOrder);
    setVisibleOnLanding(plan.visibleOnLanding);

    requestAnimationFrame(() => {
      formCardRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      setTimeout(() => {
        nameInputRef.current?.focus({ preventScroll: true });
      }, 300);
    });
  };

  // Close mobile dropdown on outside click, Escape, scroll, or resize
  useEffect(() => {
    if (!mobileMenu) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(e.target as Node)
      ) {
        setMobileMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenu(null);
    };
    const handleViewportChange = () => setMobileMenu(null);

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleViewportChange, true);
    window.addEventListener("resize", handleViewportChange);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleViewportChange, true);
      window.removeEventListener("resize", handleViewportChange);
    };
  }, [mobileMenu]);

  const openMobileMenu = (
    e: React.MouseEvent<HTMLButtonElement>,
    plan: AdminPlanRecord
  ) => {
    if (mobileMenu?.plan.id === plan.id) {
      setMobileMenu(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const estimatedHeight = 108;
    const openUpward =
      rect.bottom + estimatedHeight > window.innerHeight - 16 &&
      rect.top > estimatedHeight + 16;

    setMobileMenu({
      plan,
      top: openUpward ? rect.top - estimatedHeight - 6 : rect.bottom + 6,
      right: Math.max(12, window.innerWidth - rect.right),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await upsertPlanAction({
        id: editingPlan?.id,
        name,
        priceIdr,
        durationUnit,
        durationValue,
        accountLimit,
        featurePackagePrint,
        featureEmailSend,
        emailQuotaSingle:
          emailQuotaSingle.trim() === "" ? null : Number(emailQuotaSingle),
        emailQuotaPackage:
          emailQuotaPackage.trim() === "" ? null : Number(emailQuotaPackage),
        renewalDiscountPercent,
        displayOrder,
        visibleOnLanding,
      });
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      if (editingPlan) {
        showToast(`Perubahan pada paket "${name.trim()}" berhasil disimpan.`, "success");
        resetFormToCreate(activePlans.length + 1);
      } else {
        showToast("Paket baru berhasil ditambahkan ke katalog.", "success");
        resetFormToCreate(activePlans.length + 2);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDeleteOrArchive = async () => {
    if (!confirmPlan) return;
    const target = confirmPlan;
    setMutatingPlanId(target.id);
    try {
      const res = await deleteOrArchivePlanAction(target.id);
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      if (editingPlanId === target.id) {
        resetFormToCreate(Math.max(1, activePlans.length));
      }
      if (res.data.mode === "archived") {
        showToast(
          `Paket "${target.name}" berhasil diarsipkan dan disembunyikan dari katalog aktif.`,
          "success"
        );
      } else {
        showToast(`Paket "${target.name}" berhasil dihapus permanen.`, "success");
      }
      setConfirmPlan(null);
    } finally {
      setMutatingPlanId(null);
    }
  };

  const handleRestore = async (plan: AdminPlanRecord) => {
    setRestoringPlanId(plan.id);
    try {
      const res = await restorePlanAction(plan.id);
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast(
        `Paket "${plan.name}" berhasil dipulihkan (status Landing masih Tersembunyi).`,
        "success"
      );
    } finally {
      setRestoringPlanId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-neutral-900">
            Katalog Paket Aktif ({activePlans.length})
          </h2>
          {archivedPlans.length > 0 && (
            <button
              type="button"
              onClick={() => setShowArchived((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                showArchived
                  ? "bg-neutral-900 text-white border-neutral-900"
                  : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50"
              }`}
            >
              <span>Paket Terarsip ({archivedPlans.length})</span>
              <IconChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  showArchived ? "rotate-180" : ""
                }`}
              />
            </button>
          )}
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-neutral-50 border-y border-neutral-200 text-xs uppercase text-neutral-500">
              <tr>
                <th className="px-4 py-3">Nama Paket</th>
                <th className="px-4 py-3">Harga</th>
                <th className="px-4 py-3">Durasi &amp; Akun</th>
                <th className="px-4 py-3">Fitur &amp; Kuota</th>
                <th className="px-4 py-3">Landing</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {activePlans.map((p) => {
                const isEditingRow = editingPlanId === p.id;
                return (
                  <tr
                    key={p.id}
                    className={
                      isEditingRow
                        ? "bg-primary-light/40 transition-colors"
                        : "hover:bg-neutral-50/70 transition-colors"
                    }
                  >
                    <td className="px-4 py-3 font-semibold text-neutral-900">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span>{p.name}</span>
                        {p.isTrial && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-info-light text-info-700 font-semibold">
                            TRIAL
                          </span>
                        )}
                        {isEditingRow && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary text-white font-semibold">
                            SEDANG DIEDIT
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                      {formatRupiah(p.priceIdr, { withSpace: true })}
                    </td>
                    <td className="px-4 py-3 text-xs text-neutral-600 whitespace-nowrap">
                      {p.durationValue} {p.durationUnit === "day" ? "hari" : "bulan"} &middot; maks{" "}
                      {p.accountLimit} akun
                    </td>
                    <td className="px-4 py-3 text-xs text-neutral-600">
                      Paket: {p.featurePackagePrint ? "Ya" : "Tidak"} &middot; Email:{" "}
                      {p.featureEmailSend
                        ? `${p.emailQuotaSingle ?? "∞"} tunggal / ${p.emailQuotaPackage ?? "∞"} paket`
                        : "Tidak"}
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full font-medium ${
                          p.visibleOnLanding
                            ? "bg-success-light text-success-700"
                            : "bg-neutral-100 text-neutral-600"
                        }`}
                      >
                        {p.visibleOnLanding ? "Tampil" : "Tersembunyi"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {p.isTrial ? (
                        <span className="text-xs text-neutral-400 italic">
                          Paket sistem
                        </span>
                      ) : (
                        <>
                          {/* Desktop action buttons */}
                          <div className="hidden sm:inline-flex items-center justify-end gap-1.5">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => startEdit(p)}
                              disabled={mutatingPlanId === p.id}
                            >
                              Edit
                            </Button>
                            {p.isInUse ? (
                              <Button
                                variant="secondary"
                                size="sm"
                                className="!text-amber-700 !border-amber-200 hover:!bg-amber-50 hover:!border-amber-300"
                                onClick={() => setConfirmPlan(p)}
                                loading={mutatingPlanId === p.id}
                              >
                                Arsipkan
                              </Button>
                            ) : (
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => setConfirmPlan(p)}
                                loading={mutatingPlanId === p.id}
                              >
                                Hapus
                              </Button>
                            )}
                          </div>

                          {/* Mobile dropdown trigger */}
                          <div className="sm:hidden inline-flex justify-end">
                            <button
                              type="button"
                              aria-haspopup="menu"
                              aria-expanded={mobileMenu?.plan.id === p.id}
                              onClick={(e) => openMobileMenu(e, p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white text-neutral-700 border border-neutral-200 shadow-sm hover:bg-neutral-50 active:scale-[0.98] transition-all"
                            >
                              <span>Aksi</span>
                              <IconChevronDown
                                className={`w-3.5 h-3.5 text-neutral-500 transition-transform ${
                                  mobileMenu?.plan.id === p.id ? "rotate-180" : ""
                                }`}
                              />
                            </button>
                          </div>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
              {activePlans.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-sm text-neutral-500"
                  >
                    Belum ada paket aktif di katalog.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardBody>
      </Card>

      {showArchived && archivedPlans.length > 0 && (
        <Card className="border-dashed border-neutral-300 bg-neutral-50/50">
          <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-neutral-800">
                Paket Terarsip ({archivedPlans.length})
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Paket terarsip tidak tampil di Landing Page, Langgananku, maupun Penyesuaian Manual. Saat dipulihkan, status Landing tetap Tersembunyi hingga Anda mengaktifkannya kembali.
              </p>
            </div>
          </CardHeader>
          <CardBody className="p-0 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-neutral-100/80 border-y border-neutral-200 text-xs uppercase text-neutral-500">
                <tr>
                  <th className="px-4 py-3">Nama Paket</th>
                  <th className="px-4 py-3">Harga</th>
                  <th className="px-4 py-3">Durasi &amp; Akun</th>
                  <th className="px-4 py-3">Fitur &amp; Kuota</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/70">
                {archivedPlans.map((p) => (
                  <tr key={p.id} className="text-neutral-600">
                    <td className="px-4 py-3 font-medium text-neutral-800">
                      <div className="flex items-center gap-1.5">
                        <span>{p.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-200 text-neutral-600 font-semibold">
                          ARSIP
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                      {formatRupiah(p.priceIdr, { withSpace: true })}
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      {p.durationValue} {p.durationUnit === "day" ? "hari" : "bulan"} &middot; maks{" "}
                      {p.accountLimit} akun
                    </td>
                    <td className="px-4 py-3 text-xs">
                      Paket: {p.featurePackagePrint ? "Ya" : "Tidak"} &middot; Email:{" "}
                      {p.featureEmailSend
                        ? `${p.emailQuotaSingle ?? "∞"} tunggal / ${p.emailQuotaPackage ?? "∞"} paket`
                        : "Tidak"}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleRestore(p)}
                        loading={restoringPlanId === p.id}
                      >
                        Pulihkan
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardBody>
        </Card>
      )}

      <div ref={formCardRef} className="scroll-mt-6">
        <Card
          className={
            editingPlan
              ? "ring-2 ring-primary/30 border-primary/50 transition-all"
              : "transition-all"
          }
        >
          <CardHeader className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-neutral-900">
                {editingPlan ? "Edit Paket" : "Tambah Paket Baru"}
              </h2>
              {editingPlan && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-light text-primary">
                  {editingPlan.name}
                </span>
              )}
            </div>
            {editingPlan && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => resetFormToCreate(activePlans.length + 1)}
                disabled={saving}
              >
                Batal Edit
              </Button>
            )}
          </CardHeader>
          <CardBody className="space-y-4">
            {editingPlan && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                <IconAlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <p className="leading-relaxed">
                  <strong>Perhatian:</strong> Perubahan harga, durasi, fitur, atau kuota paket akan langsung tercermin di Landing Page, halaman Langgananku, serta berlaku untuk tenant yang sedang aktif menggunakan paket ini.
                </p>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm"
            >
              <div className="space-y-1">
                <label
                  htmlFor="plan-name"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Nama Paket <span className="text-error">*</span>
                </label>
                <input
                  ref={nameInputRef}
                  id="plan-name"
                  required
                  placeholder="Mis. Paket Semester"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="plan-price"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Harga (Rp)
                </label>
                <input
                  id="plan-price"
                  type="number"
                  min={0}
                  placeholder="150000"
                  value={priceIdr}
                  onChange={(e) => setPriceIdr(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="plan-duration"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Durasi Langganan
                </label>
                <div className="flex gap-2">
                  <input
                    id="plan-duration"
                    type="number"
                    min={1}
                    value={durationValue}
                    onChange={(e) =>
                      setDurationValue(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="w-24 px-3 py-2 rounded-xl border border-neutral-300 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                  <select
                    aria-label="Satuan Durasi"
                    value={durationUnit}
                    onChange={(e) =>
                      setDurationUnit(e.target.value as "day" | "month")
                    }
                    className="flex-1 px-3 py-2 rounded-xl border border-neutral-300 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    <option value="month">Bulan</option>
                    <option value="day">Hari</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="plan-account-limit"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Batas Akun Pengguna
                </label>
                <input
                  id="plan-account-limit"
                  type="number"
                  min={1}
                  placeholder="3"
                  value={accountLimit}
                  onChange={(e) =>
                    setAccountLimit(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="plan-discount"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Diskon Perpanjangan (%)
                </label>
                <input
                  id="plan-discount"
                  type="number"
                  min={0}
                  max={100}
                  placeholder="10"
                  value={renewalDiscountPercent}
                  onChange={(e) =>
                    setRenewalDiscountPercent(Number(e.target.value) || 0)
                  }
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="plan-order"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Urutan Tampilan
                </label>
                <input
                  id="plan-order"
                  type="number"
                  placeholder="1"
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="plan-quota-single"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Kuota Email Tunggal
                </label>
                <input
                  id="plan-quota-single"
                  type="number"
                  min={0}
                  placeholder="Kosong = tanpa batas"
                  value={emailQuotaSingle}
                  onChange={(e) => setEmailQuotaSingle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="plan-quota-package"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Kuota Email Paket
                </label>
                <input
                  id="plan-quota-package"
                  type="number"
                  min={0}
                  placeholder="Kosong = tanpa batas"
                  value={emailQuotaPackage}
                  onChange={(e) => setEmailQuotaPackage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="space-y-1">
                <span className="block text-xs font-medium text-neutral-700">
                  Opsi Fitur &amp; Visibilitas
                </span>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-xs text-neutral-700">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={featurePackagePrint}
                      onChange={(e) => setFeaturePackagePrint(e.target.checked)}
                    />
                    Cetak Paket
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={featureEmailSend}
                      onChange={(e) => setFeatureEmailSend(e.target.checked)}
                    />
                    Kirim Email
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visibleOnLanding}
                      onChange={(e) => setVisibleOnLanding(e.target.checked)}
                    />
                    Tampil di Landing
                  </label>
                </div>
              </div>

              <div className="sm:col-span-3 flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
                {editingPlan && (
                  <Button
                    variant="secondary"
                    onClick={() => resetFormToCreate(activePlans.length + 1)}
                    disabled={saving}
                  >
                    Batal
                  </Button>
                )}
                <Button type="submit" loading={saving}>
                  {editingPlan ? "Simpan Perubahan" : "Simpan Paket Baru"}
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>

      {/* Mobile action dropdown portal (never clipped by table overflow-x-auto) */}
      {mobileMenu &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={mobileMenuRef}
            role="menu"
            style={{
              position: "fixed",
              top: mobileMenu.top,
              right: mobileMenu.right,
            }}
            className="z-50 w-44 rounded-xl bg-white border border-neutral-200/90 shadow-lg ring-1 ring-black/5 py-1.5 animate-fade-in"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => startEdit(mobileMenu.plan)}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition-colors"
            >
              <svg
                className="w-4 h-4 text-neutral-500"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
              <span>Edit Paket</span>
            </button>

            <div className="my-1 border-t border-neutral-100" />

            {mobileMenu.plan.isInUse ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  const target = mobileMenu.plan;
                  setMobileMenu(null);
                  setConfirmPlan(target);
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-amber-700 hover:bg-amber-50 transition-colors"
              >
                <svg
                  className="w-4 h-4 text-amber-600"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="21 8 21 21 3 21 3 8" />
                  <rect x="1" y="3" width="22" height="5" />
                  <line x1="10" y1="12" x2="14" y2="12" />
                </svg>
                <span>Arsipkan Paket</span>
              </button>
            ) : (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  const target = mobileMenu.plan;
                  setMobileMenu(null);
                  setConfirmPlan(target);
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-error hover:bg-error-light/60 transition-colors"
              >
                <svg
                  className="w-4 h-4 text-error"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  <path d="M10 11v6" />
                  <path d="M14 11v6" />
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                </svg>
                <span>Hapus Paket</span>
              </button>
            )}
          </div>,
          document.body
        )}

      <ConfirmModal
        open={confirmPlan !== null}
        onClose={() => {
          if (!mutatingPlanId) setConfirmPlan(null);
        }}
        onConfirm={handleConfirmDeleteOrArchive}
        danger={confirmPlan ? !confirmPlan.isInUse : false}
        loading={mutatingPlanId !== null}
        title={
          confirmPlan
            ? confirmPlan.isInUse
              ? `Arsipkan Paket "${confirmPlan.name}"?`
              : `Hapus Paket "${confirmPlan.name}"?`
            : ""
        }
        message={
          confirmPlan ? (
            confirmPlan.isInUse ? (
              <>
                Paket ini sudah pernah digunakan dalam riwayat langganan atau
                pembayaran tenant sehingga tidak dihapus permanen. Paket akan{" "}
                <strong>diarsipkan</strong> (disembunyikan dari Landing Page,
                Langgananku, dan Penyesuaian Manual) tanpa mengganggu riwayat
                atau langganan aktif, dan dapat dipulihkan kapan saja.
              </>
            ) : (
              <>
                Paket ini belum pernah digunakan oleh tenant mana pun dan akan{" "}
                <strong>dihapus permanen</strong> dari katalog. Tindakan ini
                tidak dapat dibatalkan.
              </>
            )
          ) : null
        }
        confirmLabel={
          confirmPlan?.isInUse ? "Ya, Arsipkan Paket" : "Ya, Hapus Permanen"
        }
      />
    </div>
  );
}
