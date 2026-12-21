import styles from "@/app/(auth)/login/login.module.css";

export function LoginBackground() {
  return (
    <div className={styles.backdrop} aria-hidden="true">
      <div className={styles.grid} />
      <div className={styles.beams}>
        <span className={`${styles.beam} ${styles.beamH1}`} />
        <span className={`${styles.beam} ${styles.beamH2}`} />
        <span className={`${styles.beam} ${styles.beamH3}`} />
        <span className={`${styles.beam} ${styles.beamV1}`} />
        <span className={`${styles.beam} ${styles.beamV2}`} />
        <span className={`${styles.node} ${styles.nodeA}`} />
        <span className={`${styles.node} ${styles.nodeB}`} />
      </div>
    </div>
  );
}
