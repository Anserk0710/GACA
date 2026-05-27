import Link from "next/link";

import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";

export default function UnauthorizedPage() {
    return (
        <Card>
            <CardContent sx={{ p: 4 }}>
                <Typography variant="h5" color="error" sx={{ fontWeight: 700 }}>
                    You are not authorized to access this page.
                </Typography>

                <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>
                    Please login to continue.
                </Typography>

                <Link href="/">
                    <Button variant="contained">Back to Home</Button>
                </Link>
            </CardContent>
        </Card>
    )
}
