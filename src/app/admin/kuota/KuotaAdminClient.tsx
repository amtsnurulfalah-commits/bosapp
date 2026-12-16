"use client";

import React, { useState } from "react";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { useToast } from "@/components/ui/toast-host";
import { saveAddonPricesAction } from "./actions";

export function KuotaAdminClient({
  initialSingleIdr,
  initialPackageIdr,
}: {
  initialSingleIdr: number;
  initialPackageIdr: number;
}) {
  const { showToast } = useToast();
  const [singlePrice, setSinglePrice] = useState(initialSingleIdr);
  const [packagePrice, setPackagePrice] = useState(initialPackageIdr);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveAddonPricesAction(singlePrice, packagePrice);
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast("Harga add-on kuota berhasil diperbarui.", "success");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-xl">
      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-neutral-900">
            Harga Add-On Kuota Kirim Email
          </h2>
        </CardHeader>
        <CardBody className="space-y-4">
          <TextField
            id="addon-single"
            type="number"
            min={100}
            label="Harga per 1 Kirim Dokumen Tunggal (Rp)"
            required
            value={singlePrice}
            onChange={(e) => setSinglePrice(Math.floor(Number(e.target.value) || 0))}
          />
          <TextField
            id="addon-package"
            type="number"
            min={100}
            label="Harga per 1 Kirim Paket Dokumen (Rp)"
            required
            value={packagePrice}
            onChange={(e) => setPackagePrice(Math.floor(Number(e.target.value) || 0))}
          />
        </CardBody>
        <CardFooter className="flex justify-end">
          <Button type="submit" loading={saving}>
            Simpan Harga Kuota
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
