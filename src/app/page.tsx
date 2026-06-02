export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 dark:bg-zinc-950">
      <main className="flex flex-col items-center gap-4 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          TechPulse
        </h1>
        <p className="max-w-md text-lg text-zinc-600 dark:text-zinc-400">
          Agregador de noticias de tecnología — IA, programación, arquitectura y despliegue.
        </p>
        <p className="text-sm text-zinc-400 dark:text-zinc-500">Cargando feeds…</p>
      </main>
    </div>
  );
}
