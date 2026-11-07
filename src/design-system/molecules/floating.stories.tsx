import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { Info, MoreHorizontal } from "lucide-react"

import { Button } from "@/design-system/atoms/button"
import { IconButton } from "@/design-system/atoms/icon-button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/design-system/molecules/dropdown-menu"
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from "@/design-system/molecules/popover"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/design-system/molecules/tooltip"

const meta = { title: "Molekuly/Obsah/Plovoucí obsah", tags: ["!autodocs"] } satisfies Meta

export default meta

/** Krátká nápověda při najetí nebo fokusu. Nesmí v ní být nic, co je nutné vědět. */
export const Tooltip_: StoryObj = {
  name: "Tooltip",
  render: () => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger render={<IconButton aria-label="Co je CEP" />}>
          <Info />
        </TooltipTrigger>
        <TooltipContent>Celkový energetický příjem za den</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  ),
}

/** Plovoucí panel s obsahem, např. výběr data. */
export const Popover_: StoryObj = {
  name: "Popover",
  render: () => (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" size="sm" />}>Detail</PopoverTrigger>
      <PopoverContent>
        <PopoverHeader>
          <PopoverTitle>Skóre formy</PopoverTitle>
          <PopoverDescription>Počítá se z poměru svalů a tuku.</PopoverDescription>
        </PopoverHeader>
      </PopoverContent>
    </Popover>
  ),
}

/** Nabídka akcí u položky. */
export const DropdownMenu_: StoryObj = {
  name: "DropdownMenu",
  render: () => (
    <DropdownMenu>
      <DropdownMenuTrigger render={<IconButton aria-label="Další akce" />}>
        <MoreHorizontal />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Upravit</DropdownMenuItem>
        <DropdownMenuItem>Duplikovat</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">Smazat</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
}
