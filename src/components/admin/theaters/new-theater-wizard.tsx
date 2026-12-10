"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CircleCheck, Clock, Minus, Phone, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/ui/toast-provider";
import { hallsApi, theatersApi } from "@/lib/admin/theaters/api";
import { Field, PageTitle, inputClass, primaryButton } from "./theater-ui";
import { THEATERS_KEY } from "./theaters-list";

const STEPS = ["Details & location", "Hours & contacts", "Halls", "Review"] as const;
const SEATS_PER_NEW_HALL = 12 * 16;
const MAX_NEW_HALLS = 16;

type Form = { name: string; address: string; district: string; city: string; latitude: string; longitude: string };
const FIELDS: { key: keyof Form; label: string; placeholder: string; wide?: boolean }[] = [
  { key: "name", label: "Theater name", placeholder: "Maqady Heliopolis", wide: true },
  { key: "address", label: "Street address", placeholder: "12 El Merghany St, Heliopolis", wide: true },
  { key: "district", label: "District", placeholder: "Heliopolis" },
  { key: "city", label: "City", placeholder: "Cairo" },
  { key: "latitude", label: "Latitude", placeholder: "30.0911" },
  { key: "longitude", label: "Longitude", placeholder: "31.3225" },
];

function errorsOf(form: Form): Partial<Record<keyof Form, string>> {
  const coordinate = (value: string, limit: number, example: string) => {
    if (!value.trim()) return limit === 90 ? "Add latitude" : "Add longitude";
    const number = Number(value);
    return Number.isFinite(number) && Math.abs(number) <= limit ? undefined : `Use decimal degrees, e.g. ${example}`;
  };
  return {
    name: form.name.trim() ? undefined : "Give the theater a name",
    address: form.address.trim() ? undefined : "Add the street address",
    district: form.district.trim() ? undefined : "Add the district",
    city: form.city.trim() ? undefined : "Add the city",
    latitude: coordinate(form.latitude, 90, "30.0609"),
    longitude: coordinate(form.longitude, 180, "31.2194"),
  };
}

export function NewTheaterWizard() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const showToast = useToast();
  const [step, setStep] = useState(0);
  const [tried, setTried] = useState(false);
  const [halls, setHalls] = useState(6);
  const [form, setForm] = useState<Form>({
    name: "",
    address: "",
    district: "",
    city: "Cairo",
    latitude: "",
    longitude: "",
  });
  const errors = errorsOf(form);
  const valid = Object.values(errors).every((error) => !error);
  const shown = tried ? errors : {};

  const create = useMutation({
    mutationFn: async () => {
      const theater = await theatersApi.create({
        name: form.name.trim(),
        address: form.address.trim(),
        district: form.district.trim(),
        city: form.city.trim(),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
      });
      await theatersApi.replaceHours(
        theater.id,
        [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({ weekday, closed: false, opens: "12:00", closes: "01:00" })),
      );
      for (let number = 1; number <= halls; number += 1) {
        await hallsApi.create(theater.id, `Hall ${number}`);
      }
      return theater;
    },
    onSuccess: (theater) => {
      void queryClient.invalidateQueries({ queryKey: THEATERS_KEY });
      showToast({
        title: "Theater created",
        message: `${theater.name} created as a draft. Add prices and contacts, then publish.`,
        variant: "success",
      });
      router.push(`/admin/theaters/${theater.id}?tab=pricing`);
    },
    onError: (error) => showToast({ title: "Not created", message: error.message, variant: "error" }),
  });

  const next = () => {
    if (step === 0 && !valid) {
      setTried(true);
      return;
    }
    if (step < STEPS.length - 1) setStep(step + 1);
    else create.mutate();
  };

  const review = [
    ["Name", form.name || "—"],
    ["Address", `${form.address || "—"}, ${form.district} ${form.city}`.trim()],
    ["Coordinates", form.latitude && form.longitude ? `${form.latitude}, ${form.longitude}` : "—"],
    ["Halls", `${halls} halls · ${halls * SEATS_PER_NEW_HALL} seats`],
    ["Opening hours", "12:00 – 01:00 every day"],
  ];

  return (
    <div className="flex flex-col gap-[22px] pb-16">
      <PageTitle back={{ href: "/admin/theaters", label: "Theaters" }} title="New theater" />

      <ol aria-label="Steps" className="grid grid-cols-4 gap-2.5">
        {STEPS.map((label, index) => (
          <li
            key={label}
            aria-current={index === step ? "step" : undefined}
            className={`flex flex-col gap-2.5 text-[13px] font-semibold ${index <= step ? "text-stone-100" : "text-stone-500"}`}
          >
            <span
              className={`h-[3px] transition-colors ${
                index < step ? "bg-stone-300" : index === step ? "bg-orange-600" : "bg-white/[0.14]"
              }`}
            />
            <span className="flex items-center gap-2">
              {index < step && <CircleCheck aria-hidden="true" className="size-[15px]" />}
              {label}
            </span>
          </li>
        ))}
      </ol>

      <div className="flex flex-col gap-[18px] border border-white/[0.07] bg-[#151311] p-[22px]">
        {step === 0 && (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-4">
            {FIELDS.map(({ key, label, placeholder, wide }) => (
              <Field key={key} id={`nf-${key}`} label={label} error={shown[key]} className={wide ? "col-span-full" : ""}>
                <input
                  id={`nf-${key}`}
                  value={form[key]}
                  placeholder={placeholder}
                  aria-invalid={Boolean(shown[key])}
                  onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                  className={`${inputClass} h-12 text-[15px]`}
                />
              </Field>
            ))}
          </div>
        )}
        {step === 1 && (
          <div className="flex flex-col gap-3 text-[15px] text-stone-300">
            <span className="flex items-center gap-2.5">
              <Clock aria-hidden="true" className="size-[18px]" />
              Opening hours start as 12:00 – 01:00 every day. Fine-tune them after creating the theater.
            </span>
            <span className="flex items-center gap-2.5">
              <Phone aria-hidden="true" className="size-[18px]" />
              Main line and box office numbers: add them on the Contacts tab.
            </span>
          </div>
        )}
        {step === 2 && (
          <div className="flex flex-wrap items-center gap-3.5">
            <span className="text-[15px]">Number of halls</span>
            <div className="flex border border-white/[0.22]">
              <button
                type="button"
                aria-label="Fewer halls"
                onClick={() => setHalls(Math.max(1, halls - 1))}
                className="flex size-11 items-center justify-center text-stone-100"
              >
                <Minus aria-hidden="true" className="size-4" />
              </button>
              <span className="flex w-14 items-center justify-center font-mono text-lg font-bold">{halls}</span>
              <button
                type="button"
                aria-label="More halls"
                onClick={() => setHalls(Math.min(MAX_NEW_HALLS, halls + 1))}
                className="flex size-11 items-center justify-center text-stone-100"
              >
                <Plus aria-hidden="true" className="size-4" />
              </button>
            </div>
            <span className="text-sm text-stone-400">Each starts as 12 rows × 16 seats, 2D. Edit layouts later.</span>
          </div>
        )}
        {step === 3 && (
          <dl className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-x-6 gap-y-3.5">
            {review.map(([label, value]) => (
              <div key={label} className="flex flex-col gap-1.5">
                <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-stone-400">{label}</dt>
                <dd className="text-[15px] text-stone-100">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="flex flex-wrap justify-between gap-2.5 border-t border-white/[0.08] pt-4">
          <button
            type="button"
            disabled={step === 0 || create.isPending}
            onClick={() => setStep(step - 1)}
            className="h-12 border border-white/25 px-[18px] text-[15px] font-semibold text-stone-100 disabled:text-stone-600"
          >
            Back
          </button>
          <button type="button" disabled={create.isPending} onClick={next} className={primaryButton}>
            {create.isPending ? "Creating…" : step === STEPS.length - 1 ? "Create theater" : "Continue"}
            <ArrowRight aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
