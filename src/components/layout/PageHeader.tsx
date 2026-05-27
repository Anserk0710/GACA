import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

type PageHeaderProps = {
    title: string;
    description?: string;
};

export default function PageHeader({ title, description }: PageHeaderProps) {
    return (
        <Stack spacing={0.5} sx={{ mb: 3 }}>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
                {title}
            </Typography>

            {description ? (
                <Typography variant="body2" color="text.secondary">
                    {description}
                </Typography>
            ) : null}
        </Stack>
    );
}
