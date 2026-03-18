import { redirect } from "next/navigation";

// La pagina raiz redirige al dashboard.
// Si el usuario no esta autenticado, el middleware lo enviara a /login.
export default function Home() {
  redirect("/dashboard");
}
