"use client";

import { addPrintedVoucherCodes, createVoucherBatch, issueVoucher, activateVoucher } from "@/app/admin/poukazy/actions";
import { Input } from "@/design-system/atoms/input";
import { Textarea } from "@/design-system/atoms/textarea";
import { Field } from "@/design-system/molecules/field";
import { FormSelect } from "@/design-system/molecules/form-select";
import { FormDialog } from "@/design-system/organisms/form-dialog";
import { GIFT_VOUCHER_VALID_MONTHS } from "@/lib/gift-vouchers";
import { formatPrice } from "@/lib/price";

type ServiceOption = { id: string; name: string; priceCents: number };

function serviceOptions(services: ServiceOption[]) {
  return services.map((s) => ({ value: s.id, label: `${s.name} · ${formatPrice(s.priceCents)}` }));
}

// A batch of blank vouchers to print (e.g. for a gym's counter). Opens the
// print page right after.
export function CreateVoucherBatchDialog() {
  return (
    <FormDialog
      trigger="Vytisknout sadu"
      title="Vytisknout sadu poukazů"
      description="Každý dostane svůj kód a QR. Dokud se neprodá, neplatí, takže nevadí, když si ho někdo vezme. Prodaný aktivuješ tady, nebo ho kupující zaplatí sám přes QR."
      submitLabel="Vytvořit a vytisknout"
      autoClose={false}
      action={createVoucherBatch}
    >
      <Field label="Počet poukazů" htmlFor="voucher-batch-count">
        <Input id="voucher-batch-count" name="count" type="number" min="1" max="100" step="1" defaultValue="10" required />
      </Field>
    </FormDialog>
  );
}

// Codes of vouchers printed outside the app, so their QR codes work.
export function AddPrintedCodesDialog() {
  return (
    <FormDialog
      trigger="Zadat kódy z tisku"
      title="Zadat kódy z tisku"
      description="Kódy poukazů vytištěných mimo aplikaci. Uloží se jako neprodané: kdo QR naskenuje, vybere službu a zaplatí. Po zaplacení obdarovaný po naskenování uvidí, co dostal. Kódy, které už tu jsou, přeskočím."
      submitLabel="Uložit kódy"
      action={addPrintedVoucherCodes}
    >
      <Field label="Kódy (každý na vlastní řádek)" htmlFor="voucher-printed-codes">
        <Textarea
          id="voucher-printed-codes"
          name="codes"
          rows={10}
          placeholder={"MP-26-96KD2\nMP-26-4JR7A"}
          className="font-mono"
          required
        />
      </Field>
    </FormDialog>
  );
}

// Martin sold a voucher himself and it's paid: active right away.
export function IssueVoucherDialog({ services }: { services: ServiceOption[] }) {
  return (
    <FormDialog
      trigger="+ Vystavit poukaz"
      triggerVariant="default"
      title="Vystavit poukaz"
      description={`Pro zaplacený poukaz, který prodáváš sám. Hned platí, ${GIFT_VOUCHER_VALID_MONTHS} měsíců od dneška.`}
      submitLabel="Vystavit"
      action={issueVoucher}
    >
      <Field label="Služba" htmlFor="voucher-issue-service">
        <FormSelect
          id="voucher-issue-service"
          name="serviceTypeId"
          placeholder="Vyber službu"
          className="w-full"
          options={serviceOptions(services)}
        />
      </Field>
      <Field label="Kupující (nepovinné)" htmlFor="voucher-issue-buyer">
        <Input id="voucher-issue-buyer" name="buyerName" autoComplete="off" />
      </Field>
      <Field label="E-mail kupujícího (nepovinné)" htmlFor="voucher-issue-email">
        <Input id="voucher-issue-email" name="buyerEmail" type="email" autoComplete="off" />
      </Field>
      <Field label="Věnování na poukaz (nepovinné)" htmlFor="voucher-issue-dedication">
        <Textarea id="voucher-issue-dedication" name="dedication" rows={2} placeholder="Pro Janu k narozeninám" />
      </Field>
    </FormDialog>
  );
}

// A printed voucher sold for cash (at the gym): what it was sold for.
export function ActivateVoucherDialog({
  voucherId,
  code,
  services,
  defaultServiceTypeId,
}: {
  voucherId: string;
  code: string;
  services: ServiceOption[];
  defaultServiceTypeId: string | null;
}) {
  return (
    <FormDialog
      trigger="Aktivovat"
      title={`Aktivovat poukaz ${code}`}
      description={`Prodaný a zaplacený poukaz. Bude platit ${GIFT_VOUCHER_VALID_MONTHS} měsíců od dneška.`}
      submitLabel="Aktivovat"
      action={activateVoucher.bind(null, voucherId)}
    >
      <Field label="Služba" htmlFor={`voucher-activate-${voucherId}`}>
        <FormSelect
          id={`voucher-activate-${voucherId}`}
          name="serviceTypeId"
          placeholder="Vyber službu"
          className="w-full"
          defaultValue={defaultServiceTypeId ?? undefined}
          options={serviceOptions(services)}
        />
      </Field>
      <Field label="Kupující (nepovinné)" htmlFor={`voucher-activate-buyer-${voucherId}`}>
        <Input id={`voucher-activate-buyer-${voucherId}`} name="buyerName" autoComplete="off" />
      </Field>
    </FormDialog>
  );
}
