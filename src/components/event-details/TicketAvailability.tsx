
import { Batch } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Participant } from "@/components/checkout/ParticipantForm";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";

interface TicketAvailabilityProps {
    batches: Batch[];
    onPurchase: (batchId: string, quantity: number, participants: Participant[]) => void;
    isPurchasing?: boolean;
}

export function TicketAvailability({ batches, onPurchase, isPurchasing }: TicketAvailabilityProps) {
    const [quantities, setQuantities] = useState<Record<string, number>>({});

    const updateQuantity = (batchId: string, delta: number) => {
        setQuantities(prev => {
            const current = prev[batchId] || 0;
            const newValue = Math.max(0, current + delta);
            return { ...prev, [batchId]: newValue };
        });
    };

    const handlePurchase = (batch: Batch) => {
        const quantity = quantities[batch.id] || 0;
        if (quantity > 0) {
            // For now, we pass empty participants as this component likely needs to open a modal
            // or the parent handles the participant collection step.
            // However, based on the signature, it expects participants.
            // We'll pass empty array and let the parent handle validation or flow.
            onPurchase(batch.id, quantity, []);
        }
    };

    if (!batches || batches.length === 0) {
        return (
            <Card>
                <CardContent className="p-6 text-center text-muted-foreground">
                    Nenhum ingresso disponível no momento.
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-4">
            <h3 className="text-lg font-semibold">Ingressos Disponíveis</h3>
            {batches.map((batch) => (
                <Card key={batch.id} className={!batch.is_visible ? "opacity-60" : ""}>
                    <CardHeader className="pb-2">
                        <div className="flex justify-between items-start">
                            <div>
                                <CardTitle className="text-base">{batch.title}</CardTitle>
                                {batch.description && (
                                    <p className="text-sm text-muted-foreground mt-1">{batch.description}</p>
                                )}
                            </div>
                            <Badge variant={batch.available_tickets > 0 ? "default" : "destructive"}>
                                {batch.available_tickets > 0 ? "Disponível" : "Esgotado"}
                            </Badge>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="flex justify-between items-center mt-2">
                            <div className="font-bold text-lg">
                                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(batch.price)}
                            </div>

                            {batch.available_tickets > 0 && (
                                <div className="flex items-center gap-3">
                                    <div className="flex items-center border rounded-md">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8"
                                            onClick={() => updateQuantity(batch.id, -1)}
                                            disabled={!quantities[batch.id]}
                                        >
                                            <Minus className="h-4 w-4" />
                                        </Button>
                                        <span className="w-8 text-center">{quantities[batch.id] || 0}</span>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8"
                                            onClick={() => updateQuantity(batch.id, 1)}
                                            disabled={(quantities[batch.id] || 0) >= batch.available_tickets}
                                        >
                                            <Plus className="h-4 w-4" />
                                        </Button>
                                    </div>

                                    <Button
                                        onClick={() => handlePurchase(batch)}
                                        disabled={!quantities[batch.id] || isPurchasing}
                                    >
                                        {isPurchasing ? "Processando..." : "Comprar"}
                                    </Button>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}
