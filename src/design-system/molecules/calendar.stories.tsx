import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { cs } from "date-fns/locale"

import { Calendar } from "@/design-system/molecules/calendar"

const meta = { title: "Molekuly/Formulář/Calendar", tags: ["!autodocs"] } satisfies Meta

export default meta

function Demo() {
  const [date, setDate] = useState<Date | undefined>(new Date())
  return <Calendar mode="single" locale={cs} selected={date} onSelect={setDate} />
}

/** Měsíční kalendář. Ve formuláři ho obaluje `DatePickerField`, s časy `SlotPicker`. */
export const Výchozí: StoryObj = { render: () => <Demo /> }
