import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { DarkModeToggle } from '@/components/app/DarkModeToggle';

/** Public QA page for card + outline button tokens (no auth). */
export default function DesignFixturesPage() {
  return (
    <div className='bb-safe-screen flex min-h-svh flex-col items-center justify-center gap-6 bg-background px-4 py-12'>
      <div className='flex w-full max-w-md items-center justify-between gap-4'>
        <p className='text-[13px] text-muted-foreground'>Design fixtures</p>
        <DarkModeToggle />
      </div>
      <Card className='w-full max-w-md gap-4 py-5'>
        <CardHeader className='px-5 sm:px-6'>
          <CardTitle className='text-base font-semibold'>
            Left to budget
          </CardTitle>
        </CardHeader>
        <CardContent className='flex items-center justify-between gap-3 px-5 sm:px-6'>
          <span className='bb-num text-[32px]'>$420.00</span>
          <Button variant='outline' size='default'>
            Edit
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}