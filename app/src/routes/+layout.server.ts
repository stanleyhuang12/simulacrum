import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, route }) => ({
    expires: route.id === '/' ? null : locals.session?.expires
});
