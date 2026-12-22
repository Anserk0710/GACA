"use client";
import { Alert, Button, Input } from "antd";
import { EnvelopeSimpleIcon } from "@phosphor-icons/react/dist/csr/EnvelopeSimple";
import { LockKeyIcon } from "@phosphor-icons/react/dist/csr/LockKey";
import { EyeIcon } from "@phosphor-icons/react/dist/csr/Eye";
import { EyeSlashIcon } from "@phosphor-icons/react/dist/csr/EyeSlash";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/csr/ArrowRight";
import { Field } from "@/components/form/Field";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { loginSchema, type LoginInput } from "@/features/auth/schemas";

export function LoginForm() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState("");

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(values: LoginInput) {
    setErrorMessage("");

    const result = await signIn("credentials", {
      email: values.email,
      password: values.password,
      redirect: false,
    });

    if (result?.error) {
      setErrorMessage(
        "Login gagal. Periksa email dan kata sandi atau coba lagi setelah satu menit.",
      );
      return;
    }

    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {errorMessage && <Alert type="error" title={errorMessage} showIcon />}
      <Field id="email" label="Email" error={errors.email?.message}>
        <Controller
          name="email"
          control={control}
          render={({ field }) => (
            <Input
              {...field}
              id="email"
              size="large"
              type="email"
              inputMode="email"
              placeholder="nama@perusahaan.co.id"
              prefix={<EnvelopeSimpleIcon size={20} />}
              autoComplete="email"
              disabled={isSubmitting}
              status={errors.email ? "error" : undefined}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "email-error" : undefined}
            />
          )}
        />
      </Field>
      <Field id="password" label="Kata sandi" error={errors.password?.message}>
        <Controller
          name="password"
          control={control}
          render={({ field }) => (
            <Input.Password
              {...field}
              id="password"
              size="large"
              placeholder="Minimal 8 karakter"
              prefix={<LockKeyIcon size={20} />}
              iconRender={(visible) =>
                visible ? <EyeSlashIcon size={20} /> : <EyeIcon size={20} />
              }
              autoComplete="current-password"
              disabled={isSubmitting}
              status={errors.password ? "error" : undefined}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : undefined}
            />
          )}
        />
      </Field>
      <Button
        type="primary"
        htmlType="submit"
        size="large"
        block
        loading={isSubmitting}
      >
        Masuk <ArrowRightIcon size={20} />
      </Button>
    </form>
  );
}
