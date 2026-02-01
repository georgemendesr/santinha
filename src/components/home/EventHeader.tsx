
import { ImageWithFallback } from "@/components/common/ImageWithFallback";
import { Event } from "@/types";

interface EventHeaderProps {
  event?: Event;
}

export function EventHeader({ event }: EventHeaderProps) {
  return (
    <div className="relative h-[60vh] flex items-center justify-center overflow-hidden">
      {/* Imagem de fundo principal */}
      <div className="absolute inset-0">
        <div className="relative h-full w-full">
          <div className="absolute inset-0 bg-black/50 z-10" />
          <ImageWithFallback
            src="/uploads/Capasanta.png"
            alt="Santa Hora Ambiente"
            eventTitle="Background Santa Hora"
            className="w-full h-full object-cover"
            loading="eager"
          />
        </div>
      </div>

      {/* Conteúdo principal */}
      <div className="relative z-20 container mx-auto px-4">
        <div className="max-w-4xl mx-auto text-center">
          {/* Logo dourada para fundos escuros */}
          <div className="animate-fade-in mb-8">
            <ImageWithFallback
              src="/uploads/LOGO SANTA.png"
              alt="Santa Hora" 
              eventTitle="Logo Santa Hora"
              className="h-24 sm:h-32 lg:h-40 mx-auto hover:scale-105 transition-transform duration-300 filter drop-shadow-2xl"
              loading="eager"
            />
          </div>

          {/* Informações do evento se disponível */}
          {event && (
            <div className="bg-black/30 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
              <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-4 leading-tight">
                {event.title}
              </h1>
              
              <div className="flex flex-wrap justify-center gap-4 text-sm sm:text-base">
                {event.date && (
                  <div className="bg-orange-500 text-white px-4 py-2 rounded-full font-semibold font-body">
                    📅 {new Date(event.date).toLocaleDateString('pt-BR')}
                  </div>
                )}
                
                {event.time && (
                  <div className="bg-red-500 text-white px-4 py-2 rounded-full font-semibold font-body">
                    � {event.time}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
