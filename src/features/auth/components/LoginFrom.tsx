"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";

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
            setErrorMessage("Email atau Password Salah, atau User Tidak Aktif");
            return;
        }

        router.replace("/dashboard");
        router.refresh();
    }

    return (
        <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
            {errorMessage ?(
                <Alert severity="error" sx={{ mb: 2 }}>
                    {errorMessage}
                </Alert>
            ) : null}

            <Controller
                name="email"
                control={control}
                render={({ field }) => (
                    <TextField
                        {...field}
                        label="Email"
                        type="email"
                        fullWidth
                        margin="normal"
                        error={Boolean(errors.email)}
                        helperText={errors.email?.message}
                        autoComplete="email"
                        disabled={isSubmitting}
                    />
                )}
            />

            <Controller
                name="password"
                control={control}
                render={({ field }) => (
                    <TextField
                        {...field}
                        label="Password"
                        type="password"
                        fullWidth
                        margin="normal"
                        error={Boolean(errors.password)}
                        helperText={errors.password?.message}
                        autoComplete="password"
                        disabled={isSubmitting}
                    />
                )}
            />

            <Button
                type="submit"
                fullWidth
                variant="contained"
                size="large"
                sx={{ mt: 2 }}
                disabled={isSubmitting}
            >
                Masuk
            </Button>
        </Box>
    );
}