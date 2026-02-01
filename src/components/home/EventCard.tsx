
import { Link } from "react-router-dom";
import { Event } from "@/types";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { MapPin, Calendar, Clock, Ticket } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { ctaBuy } from "@/copy";
import { ImageWithFallback } from "@/components/common/ImageWithFallback";
import { getEventImageUrl } from "@/utils/imageUtils";

interface EventCardProps {
  event: Event;
  batchInfo: {
    name: string;
    class: string;
  };
  onPurchase: () => void;
  isPending: boolean;
}

export function EventCard({ event, batchInfo, onPurchase, isPending }: EventCardProps) {
  return (
    <div className="max-w-6xl mx-auto">
      {/* Container principal com layout grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
        
        {/* Coluna esquerda - Flyer do evento */}
        <div className="order-2 lg:order-1">
          <div className="relative group overflow-hidden rounded-2xl shadow-2xl bg-white">
            <ImageWithFallback
              src={getEventImageUrl(event.image, event.title)}
              alt={`Flyer - ${event.title}`}
              eventTitle={event.title}
              className="w-full aspect-[1350/1080] object-contain bg-white"
            />
            
            {/* Overlay sutil no hover */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-all duration-300" />
          </div>
        </div>

        {/* Coluna direita - Informações do evento */}
        <div className="order-1 lg:order-2 space-y-8">
          
          {/* Badge do lote */}
          <div className="flex justify-start">
            <div className="relative">
              <div className="bg-gradient-to-r from-orange-500 to-red-500 text-white px-6 py-3 rounded-full font-bold text-sm shadow-lg">
                {batchInfo.name}
              </div>
            </div>
          </div>

          {/* Título principal */}
          <div>
            <h2 className="font-display text-4xl lg:text-5xl xl:text-6xl font-bold text-gray-900 mb-4 leading-tight">
              {event.title}
            </h2>
            <div className="w-20 h-1 bg-gradient-to-r from-orange-500 to-red-500 rounded-full" />
          </div>

          {/* Grid de informações */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            
            {/* Data */}
            <div className="flex items-center gap-4 bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
              <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center flex-shrink-0">
                <Calendar className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-gray-500 text-sm font-medium font-body">Data</p>
                <p className="text-gray-900 text-lg font-bold font-body">
                  {format(new Date(event.date), "dd/MM/yyyy", { locale: ptBR })}
                </p>
              </div>
            </div>

            {/* Horário */}
            <div className="flex items-center gap-4 bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
              <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center flex-shrink-0">
                <Clock className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-gray-500 text-sm font-medium font-body">Horário</p>
                <p className="text-gray-900 text-lg font-bold font-body">{event.time}</p>
              </div>
            </div>
          </div>

          {/* Botão de compra refinado */}
          <div className="pt-4">
            <button 
              className="w-full bg-gradient-to-r from-orange-500 via-red-500 to-orange-600 hover:from-orange-600 hover:via-red-600 hover:to-orange-700 text-white font-bold text-xl px-8 py-6 rounded-2xl shadow-xl transform hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 font-display"
              onClick={onPurchase}
              disabled={isPending}
            >
              <div className="flex items-center justify-center gap-3">
                <Ticket className="h-6 w-6" />
                <span>{ctaBuy}</span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
