import { redirect } from "next/navigation";

import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";

import { auth } from "@/auth";
import { LoginForm } from "@/features/auth/components/LoginFrom";

export default async function LoginPage() {
    const session = await auth();

    if (session?.user) {
        redirect("/dashboard");
    }

    return (
        <Box
            sx={{
                minHeight: "100vh",
                bgcolor: "background.default",
                display: "flex",
                alignItems: "center",
            }}
        >
            <Container maxWidth="xs">
                <Card>
                    <CardContent sx={{ p: 4 }}>
                        <Typography variant="h4" sx={{ fontWeight: 700, textAlign: "center" }}>
                            GACA
                        </Typography>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ mt: 1, mb: 3, textAlign: "center" }}
                        >
                            General Affair Controlling Assets
                        </Typography>
                        <LoginForm />
                    </CardContent>
                </Card>
            </Container>
        </Box>
    );
}
