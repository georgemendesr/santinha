
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { isOffline } from "@/lib/localDatabase";
import { LogIn, UserPlus, Mail, CheckCircle2 } from "lucide-react";
import { useReferralTracking } from "@/hooks/useReferralTracking";
import { ReferralBanner } from "@/components/referral/ReferralBanner";

export default function Auth() {
  const navigate = useNavigate();
  const { session, devSignIn } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [signUpSuccess, setSignUpSuccess] = useState(false);
  const { processStoredReferral } = useReferralTracking();

  if (session) {
    navigate("/");
    return null;
  }

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      // Processar indicação armazenada após login
      processStoredReferral();
      toast.success("Login realizado com sucesso!");
      navigate("/");
    } catch (error: any) {
      toast.error("Erro ao fazer login: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) throw error;

      setSignUpSuccess(true);
      e.currentTarget.reset();
      
    } catch (error: any) {
      toast.error("Erro ao criar conta: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/20 to-secondary/20">
      <div className="container mx-auto px-4 py-8">
        <ReferralBanner />
        <Card className="w-full max-w-lg mx-auto">
          <CardHeader>
            <CardTitle>Bem-vindo!</CardTitle>
            <CardDescription>
              Faça login ou crie uma conta para continuar
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isOffline() && (
              <div className="mb-6 p-4 rounded-lg border bg-amber-50 border-amber-200">
                <p className="text-sm text-amber-800 font-medium mb-3">Modo offline: use um dos logins de desenvolvimento</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Button variant="default" onClick={() => { devSignIn("admin"); navigate("/"); }}>
                    Entrar como Admin
                  </Button>
                  <Button variant="outline" onClick={() => { devSignIn("user"); navigate("/"); }}>
                    Entrar como Usuário
                  </Button>
                </div>
              </div>
            )}
            <Tabs defaultValue="login">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Login</TabsTrigger>
                <TabsTrigger value="signup">Criar Conta</TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div>
                    <Input
                      type="email"
                      name="email"
                      placeholder="Digite seu email"
                      required
                    />
                  </div>
                  <div>
                    <Input
                      type="password"
                      name="password"
                      placeholder="Digite sua senha"
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    <LogIn className="mr-2 h-4 w-4" />
                    {isLoading ? "Entrando..." : "Entrar"}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup">
                {signUpSuccess ? (
                  <div className="text-center space-y-4 py-8">
                    <div className="flex justify-center">
                      <CheckCircle2 className="h-16 w-16 text-green-500" />
                    </div>
                    <h3 className="text-xl font-semibold text-green-600">Conta criada com sucesso!</h3>
                    <div className="space-y-2">
                      <p className="text-gray-600">
                        Enviamos um email de confirmação para você.
                      </p>
                      <div className="flex justify-center items-center text-gray-500">
                        <Mail className="h-4 w-4 mr-2" />
                        <span>Verifique sua caixa de entrada</span>
                      </div>
                    </div>
                    <Button 
                      variant="outline" 
                      className="mt-4"
                      onClick={() => setSignUpSuccess(false)}
                    >
                      Criar outra conta
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleSignUp} className="space-y-4">
                    <div>
                      <Input
                        type="email"
                        name="email"
                        placeholder="Digite seu email"
                        required
                      />
                    </div>
                    <div>
                      <Input
                        type="password"
                        name="password"
                        placeholder="Digite sua senha"
                        required
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={isLoading}>
                      <UserPlus className="mr-2 h-4 w-4" />
                      {isLoading ? "Criando conta..." : "Criar conta"}
                    </Button>
                  </form>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
          <CardFooter className="justify-center">
            <p className="text-sm text-gray-500">
              Ao criar uma conta, você concorda com nossos termos de uso e política de privacidade.
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
