import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EditPackageGroupDialog } from "@contexts/warehouse/ui/components/EditPackageGroupDialog";

const setup = (initialInvoiceNumber: string) => {
  const onSave = vi.fn().mockResolvedValue(undefined);
  const dialog = (groupId: string, invoice: string, open = true) => (
    <EditPackageGroupDialog
      open={open}
      groupId={groupId}
      initialStatus="AUTHORIZED"
      initialInvoiceNumber={invoice}
      onClose={() => {}}
      onSave={onSave}
    />
  );
  const { rerender } = render(dialog("g1", initialInvoiceNumber));
  return { onSave, rerender, dialog };
};
const invoiceInput = () => screen.getByLabelText("Número de factura");
const save = () => fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

describe("EditPackageGroupDialog", () => {
  it("conserva la factura al guardar sin tocarla", async () => {
    const { onSave } = setup("FAC-1");
    expect(invoiceInput()).toHaveValue("FAC-1");
    save();
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith("g1", { invoiceNumber: "FAC-1", status: "AUTHORIZED" }),
    );
  });

  it("envía vacío al borrar una factura existente", async () => {
    const { onSave } = setup("FAC-1");
    fireEvent.change(invoiceInput(), { target: { value: " " } });
    save();
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith("g1", { invoiceNumber: "", status: "AUTHORIZED" }),
    );
  });

  it("omite la factura si el grupo nunca tuvo", async () => {
    const { onSave } = setup("");
    save();
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith("g1", { invoiceNumber: undefined, status: "AUTHORIZED" }),
    );
  });

  it("no pasa el texto de un grupo al siguiente", () => {
    const { rerender, dialog } = setup("FAC-1");
    fireEvent.change(invoiceInput(), { target: { value: "A MEDIAS" } });
    rerender(dialog("g1", "", false));
    rerender(dialog("g2", ""));
    expect(invoiceInput()).toHaveValue("");
  });
});
