import Image from "next/image";
import { redirect } from "next/navigation";
import { QrCodeIcon } from "@phosphor-icons/react/dist/ssr/QrCode";
import { ArrowsLeftRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowsLeftRight";
import { FileTextIcon } from "@phosphor-icons/react/dist/ssr/FileText";
import { ShieldCheckIcon } from "@phosphor-icons/react/dist/ssr/ShieldCheck";
import { auth } from "@/auth";
import { LoginBackground } from "@/features/auth/components/LoginBackground";
import { LoginForm } from "@/features/auth/components/LoginFrom";
import styles from "./login.module.css";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <div className={styles.screen}>
      <LoginBackground />

      <header className={styles.topbar}>
        <div className={styles.topbarInner}>
          <div className={styles.brand}>
            <Image
              src="/Logo/Logo.png"
              alt=""
              width={28}
              height={28}
              priority
            />
            <span>GACA</span>
          </div>
          <span className={styles.subtitle}>
            General Affair Controlling Assets
          </span>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.card} aria-labelledby="login-heading">
          <div className={styles.cardHead}>
            <h1 id="login-heading">Masuk ke GACA</h1>
            <p>Gunakan email kerja dan kata sandi akun Anda</p>
          </div>
          <div className={styles.cardBody}>
            <LoginForm />
          </div>
          <div className={styles.cardFoot}>
            <ShieldCheckIcon size={18} aria-hidden="true" />
            <span>
              Sesi terautentikasi dan aktivitas tercatat di log audit
            </span>
          </div>
        </section>

        <ul className={styles.strip} aria-label="Modul utama GACA">
          <li className={styles.stripItem}>
            <QrCodeIcon
              size={18}
              className={styles.stripIcon}
              aria-hidden="true"
            />
            <div>
              <strong className={styles.stripTitle}>Pelacakan QR</strong>
              <span className={styles.stripDesc}>
                Verifikasi label aset langsung di lapangan
              </span>
            </div>
          </li>
          <li className={styles.stripItem}>
            <ArrowsLeftRightIcon
              size={18}
              className={styles.stripIcon}
              aria-hidden="true"
            />
            <div>
              <strong className={styles.stripTitle}>Inventaris &amp; PIC</strong>
              <span className={styles.stripDesc}>
                Pencatatan cabang, lokasi, dan penanggung jawab
              </span>
            </div>
          </li>
          <li className={styles.stripItem}>
            <FileTextIcon
              size={18}
              className={styles.stripIcon}
              aria-hidden="true"
            />
            <div>
              <strong className={styles.stripTitle}>APAR &amp; Laporan</strong>
              <span className={styles.stripDesc}>
                Pantau jadwal inspeksi dan ekspor laporan
              </span>
            </div>
          </li>
        </ul>
      </main>
    </div>
  );
}
