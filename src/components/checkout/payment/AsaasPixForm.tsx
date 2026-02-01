
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Copy, Check, RefreshCw } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { QRCodeSVG } from "qrcode.react";

interface AsaasPixFormProps {
    pixPayload: string;  // The Copy & Paste string
    pixImageBase64?: string; // Optional base64 image if Asaas returns it
    expirationDate?: string;
    onRefreshStatus?: () => void;
}

export function AsaasPixForm({ pixPayload, pixImageBase64, expirationDate, onRefreshStatus }: AsaasPixFormProps) {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(pixPayload);
        setCopied(true);
        toast.success("Código PIX copiado!");
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <Card className="border-2 border-primary/20">
            <CardHeader>
                <CardTitle className="text-center">Pagamento via PIX</CardTitle>
                <CardDescription className="text-center">
                    Escaneie o QR Code ou use o código Copia e Cola.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex flex-col items-center justify-center p-4 bg-white rounded-lg w-fit mx-auto border shadow-sm">
                    {pixImageBase64 ? (
                        <img src={`data:image/png;base64,${pixImageBase64}`} alt="QR Code Pix" className="w-[200px] h-[200px]" />
                    ) : (
                        <QRCodeSVG value={pixPayload} size={200} />
                    )}
                </div>

                <div className="space-y-2">
                    <Label>Código Pix Copia e Cola</Label>
                    <div className="flex gap-2">
                        <Input value={pixPayload} readOnly className="bg-muted font-mono text-xs" />
                        <Button size="icon" variant="outline" onClick={handleCopy}>
                            {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                        </Button>
                    </div>
                </div>

                {expirationDate && (
                    <p className="text-center text-sm text-yellow-600">
                        Pague até: {new Date(expirationDate).toLocaleString()}
                    </p>
                )}

                <div className="text-center space-y-2">
                    <p className="text-sm text-muted-foreground animate-pulse">
                        Aguardando pagamento...
                    </p>
                    {onRefreshStatus && (
                        <Button variant="ghost" size="sm" onClick={onRefreshStatus}>
                            <RefreshCw className="mr-2 h-4 w-4" /> Verificar Status
                        </Button>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
