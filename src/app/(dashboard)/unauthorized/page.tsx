import { Result, Button } from "antd";

export default function UnauthorizedPage() {
  return (
    <Result
      status="403"
      title="Akses ditolak"
      subTitle="Akun Anda tidak memiliki izin untuk membuka halaman ini."
      extra={
        <Button href="/" type="primary">
          Kembali ke beranda
        </Button>
      }
    />
  );
}
