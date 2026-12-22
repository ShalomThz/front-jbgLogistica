import type {
  CloverCheckout,
  CloverCheckoutEmailRecipient,
} from "@contexts/sales/domain/schemas/CloverCheckout";
import { parseApiError } from "@contexts/shared/infrastructure/http/errors";
import {
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Input,
  Label,
} from "@contexts/shared/shadcn";
import { cn } from "@contexts/shared/shadcn/lib/utils";
import {
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  Mail,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

interface EmailParty {
  name: string;
  email: string | null;
}

interface Props {
  outstanding: number;
  checkout: CloverCheckout | null;
  onCreate: (amount: { amount: number; currency: "USD" }) => Promise<unknown>;
  origin: EmailParty;
  destination: EmailParty;
  onSendEmail: (
    recipient: CloverCheckoutEmailRecipient,
  ) => Promise<{ recipientEmail: string }>;
  isLoading: boolean;
  isSendingEmail: boolean;
  error?: string | null;
  billedCurrency?: string;
  billedPending?: number;
  exchangeRate?: number | null;
  isLoadingRate?: boolean;
  rateError?: string | null;
}

const money = (amount: number) => `$${amount.toFixed(2)} USD`;

export const CloverCheckoutPanel = ({
  outstanding,
  checkout,
  onCreate,
  origin,
  destination,
  onSendEmail,
  isLoading,
  isSendingEmail,
  error,
  billedCurrency = "USD",
  billedPending = outstanding,
  exchangeRate = 1,
  isLoadingRate = false,
  rateError = null,
}: Props) => {
  const [amount, setAmount] = useState(outstanding.toFixed(2));

  useEffect(() => {
    setAmount(outstanding.toFixed(2));
  }, [outstanding]);

  // Solo para decidir y confirmar a quién va dirigido antes de generar el
  // enlace — el envío real del correo sigue siendo una acción aparte, ya
  // creado el checkout (ver el dropdown "Enviar por correo" más abajo).
  const [previewRecipient, setPreviewRecipient] =
    useState<CloverCheckoutEmailRecipient>("origin");
  const previewParty = previewRecipient === "origin" ? origin : destination;

  const isUSD = billedCurrency === "USD";
  const numericAmount = Number(amount);
  const isValid =
    !isLoadingRate &&
    !rateError &&
    Number.isFinite(numericAmount) &&
    numericAmount > 0 &&
    Math.round(numericAmount * 100) <= Math.round(outstanding * 100);
  const isActive = checkout?.status === "PENDING";
  // Mismo cálculo que el back (CreateCloverCheckoutUseCase): 3% redondeado en
  // centavos. Con `× 1.03` en dólares la vista previa podía diferir un
  // centavo de lo que Clover cobra de verdad.
  const amountInCents = Math.round(numericAmount * 100);
  const previewTotal = (amountInCents + Math.round(amountInCents * 0.03)) / 100;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!isValid) return;
    try {
      await onCreate({ amount: numericAmount, currency: "USD" });
    } catch {
      // The mutation exposes its error through the error prop.
    }
  };

  const copyLink = async () => {
    if (!checkout) return;
    await navigator.clipboard.writeText(checkout.href);
    toast.success("Enlace de Clover copiado");
  };

  const sendEmail = async (recipient: CloverCheckoutEmailRecipient) => {
    try {
      const { recipientEmail } = await onSendEmail(recipient);
      toast.success(`Enlace enviado a ${recipientEmail}`);
    } catch (err) {
      toast.error(parseApiError(err));
    }
  };

  return (
    <section className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/[0.06]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-medium">
          <Link2 className="size-4 text-emerald-700 dark:text-emerald-400" />
          Cobro con Clover
        </div>
        {checkout?.status === "APPROVED" && (
          <Badge className="bg-emerald-600">
            <CheckCircle2 className="size-3" /> Pagado
          </Badge>
        )}
        {isActive && <Badge variant="outline">Enlace activo</Badge>}
      </div>

      {isActive && checkout ? (
        <div className="space-y-3">
          <div>
            <div className="text-lg font-semibold tabular-nums">
              {money(checkout.amount.amount + checkout.feeAmount.amount)}
            </div>
            {/* Un enlace creado antes de la comisión la trae en 0: ahí no hay
                desglose que mostrar. */}
            {checkout.feeAmount.amount > 0 && (
              <p className="text-xs text-muted-foreground tabular-nums">
                Abono a la orden {money(checkout.amount.amount)} + cargo por
                procesamiento (3%) {money(checkout.feeAmount.amount)}
              </p>
            )}
            {!isUSD && exchangeRate && exchangeRate > 0 && (
              <p className="text-xs text-muted-foreground tabular-nums">
                ≈ ${(checkout.amount.amount / exchangeRate).toFixed(2)} {billedCurrency}{" "}
                de abono
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Vence {new Date(checkout.expiresAt).toLocaleTimeString()}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={copyLink}>
              <Copy className="size-4" /> Copiar
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline" disabled={isSendingEmail}>
                  <Mail className="size-4" />
                  {isSendingEmail ? "Enviando…" : "Enviar por correo"}
                  <ChevronDown className="size-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem
                  disabled={!origin.email}
                  onClick={() => sendEmail("origin")}
                >
                  Al remitente
                  <span className="ml-auto text-xs text-muted-foreground">
                    {origin.email ?? "sin correo"}
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={!destination.email}
                  onClick={() => sendEmail("destination")}
                >
                  Al destinatario
                  <span className="ml-auto text-xs text-muted-foreground">
                    {destination.email ?? "sin correo"}
                  </span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button asChild>
              <a href={checkout.href} target="_blank" rel="noreferrer">
                <ExternalLink className="size-4" /> Abrir enlace
              </a>
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {checkout?.status === "APPROVED" && (
            <p className="text-sm text-emerald-700 dark:text-emerald-300">
              Clover cobró {money(checkout.amount.amount + checkout.feeAmount.amount)}
              {checkout.feeAmount.amount > 0 &&
                ` (abono de ${money(checkout.amount.amount)} + cargo por procesamiento)`}
              . Puedes generar otro enlace por el saldo
              restante.
            </p>
          )}
          {checkout?.status === "DECLINED" && (
            <p className="text-sm text-destructive">
              Clover no aprobó el intento anterior. Puedes generar otro enlace.
            </p>
          )}
          {checkout?.status === "EXPIRED" && (
            <p className="text-sm text-muted-foreground">
              El enlace anterior expiró. Genera uno nuevo para continuar.
            </p>
          )}

          {!isUSD && isLoadingRate && (
            <div className="flex items-center gap-2 rounded-md border bg-background/60 p-2.5 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              <span>Consultando tipo de cambio actual a USD…</span>
            </div>
          )}

          {!isUSD && rateError && (
            <div className="rounded-md border border-destructive/20 bg-destructive/10 p-2.5 text-xs text-destructive">
              {rateError}
            </div>
          )}

          {!isUSD && !isLoadingRate && !rateError && exchangeRate && exchangeRate > 0 && (
            <div className="rounded-md border bg-background/60 p-2.5 text-xs space-y-1">
              <div className="flex items-center justify-between font-medium">
                <span>Saldo pendiente:</span>
                <span className="tabular-nums font-semibold">
                  ${billedPending.toFixed(2)} {billedCurrency}
                </span>
              </div>
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Equivalente en USD:</span>
                <span className="tabular-nums font-semibold text-foreground">
                  ${outstanding.toFixed(2)} USD
                </span>
              </div>
              <div className="border-t border-dashed pt-1 text-[11px] text-muted-foreground">
                Tipo de cambio: 1 USD ≈ ${(1 / exchangeRate).toFixed(2)} {billedCurrency} (1 {billedCurrency} = ${exchangeRate.toFixed(4)} USD)
              </div>
            </div>
          )}

          <form className="space-y-3" onSubmit={submit}>
            <div className="space-y-1.5">
              <Label>¿A quién se le va a enviar?</Label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={previewRecipient === "origin" ? "default" : "outline"}
                  className="flex-1"
                  onClick={() => setPreviewRecipient("origin")}
                >
                  Remitente
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={previewRecipient === "destination" ? "default" : "outline"}
                  className="flex-1"
                  onClick={() => setPreviewRecipient("destination")}
                >
                  Destinatario
                </Button>
              </div>
              <div className="rounded-md border bg-background/60 px-3 py-2">
                <p className="text-sm font-medium">{previewParty.name}</p>
                <p
                  className={cn(
                    "text-xs",
                    previewParty.email ? "text-muted-foreground" : "text-destructive",
                  )}
                >
                  {previewParty.email ??
                    "Sin correo registrado — agrega uno para poder enviarle el enlace"}
                </p>
              </div>
              <p className="text-xs text-muted-foreground">
                Es solo para confirmar a quién va dirigido; el envío se hace
                después de generar el enlace.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="clover-checkout-amount">
                Monto a cobrar con Clover
              </Label>
              <Input
                id="clover-checkout-amount"
                type="number"
                min="0.01"
                max={outstanding.toFixed(2)}
                step="0.01"
                disabled={isLoadingRate || Boolean(rateError)}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Saldo máximo disponible: {money(outstanding)}. Clover procesará
                el cobro en USD.
                {isValid && (
                  <span className="block mt-0.5">
                    El cliente pagará {money(previewTotal)} (incluye
                    3% de cargo por procesamiento).
                  </span>
                )}
                {!isUSD && exchangeRate && exchangeRate > 0 && numericAmount > 0 && numericAmount <= outstanding && (
                  <span className="block mt-0.5 text-emerald-700 dark:text-emerald-400">
                    Abonará aprox. ${(numericAmount / exchangeRate).toFixed(2)} {billedCurrency} a la orden.
                  </span>
                )}
              </p>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button
              type="submit"
              disabled={!isValid || isLoading || isLoadingRate || Boolean(rateError)}
            >
              <Link2 className="size-4" />
              {isLoading ? "Generando…" : "Generar enlace"}
            </Button>
          </form>
        </div>
      )}
    </section>
  );
};
